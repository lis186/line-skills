import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Private fd 3/4 CDP pipe, as in Flex preview.mjs; no listening TCP port or external assets.
export async function screenshot(html, { width, height, scale = 3, out, chrome = process.env.CHROME_PATH } = {}) {
  if (![width, height, scale].every(n => Number.isFinite(n) && n > 0) || width > 2000 || height > 4000 || scale > 4) throw new Error('invalid screenshot dimensions');
  chrome ||= [
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  ].find(existsSync);
  if (!chrome || !existsSync(chrome)) throw new Error('Chrome not found; set CHROME_PATH');
  const work = mkdtempSync(join(tmpdir(), 'line-preview-'));
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-pipe', `--user-data-dir=${join(work, 'profile')}`,
    '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--disable-extensions', '--disable-sync',
    '--disable-background-networking', '--disable-component-update', '--disable-features=MediaRouter,OptimizationHints', 'about:blank'],
  { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
  const pending = new Map();
  let seq = 0, buffer = '';
  const fail = () => { for (const { reject, timer } of pending.values()) { clearTimeout(timer); reject(new Error('Chrome exited or pipe failed')); } pending.clear(); };
  proc.on('error', fail); proc.on('exit', fail);
  proc.stdio[3].on('error', fail); proc.stdio[4].on('error', fail);
  proc.stdio[4].on('data', chunk => {
    buffer += chunk;
    let end;
    while ((end = buffer.indexOf('\0')) >= 0) {
      const raw = buffer.slice(0, end); buffer = buffer.slice(end + 1);
      let m; try { m = JSON.parse(raw); } catch { continue; }
      const p = pending.get(m.id);
      if (p) { clearTimeout(p.timer); pending.delete(m.id); m.error ? p.reject(new Error('Chrome protocol error')) : p.resolve(m.result); }
    }
  });
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (proc.exitCode !== null || proc.signalCode !== null) return reject(new Error('Chrome exited'));
    const id = ++seq;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error('Chrome command timed out')); }, 15000);
    pending.set(id, { resolve, reject, timer });
    proc.stdio[3].write(JSON.stringify({ id, method, params, sessionId }) + '\0');
  });
  try {
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
    await send('Page.enable', {}, sessionId);
    await send('Network.enable', {}, sessionId);
    await send('Network.setBlockedURLs', { urls: ['http://*', 'https://*', 'file://*', 'ftp://*'] }, sessionId);
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: true }, sessionId);
    const { frameTree } = await send('Page.getFrameTree', {}, sessionId);
    await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html }, sessionId);
    const ready = await send('Runtime.evaluate', { expression: `(async()=>{await document.fonts.ready; await Promise.all([...document.images].map(i=>i.decode())); return true})()`, awaitPromise: true, returnByValue: true }, sessionId);
    if (ready.exceptionDetails || ready.result?.value !== true) throw new Error('image failed to decode');
    const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width, height, scale: 1 } }, sessionId);
    writeFileSync(out, Buffer.from(shot.data, 'base64'));
  } finally {
    fail();
    if (proc.exitCode === null && proc.signalCode === null) {
      const exit = new Promise(resolve => proc.once('exit', resolve));
      proc.kill('SIGKILL'); await exit;
    }
    rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
}
