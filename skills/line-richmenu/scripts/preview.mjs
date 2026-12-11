#!/usr/bin/env node
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkAreas } from './check-areas.mjs';
import { checkImage } from './check-image.mjs';
import { screenshot } from './lib/chrome-cdp.mjs';
const escape = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export function layout(menu, width = 430) {
  if (!Number.isInteger(width) || width < 200 || width > 1000) throw new Error('width must be integer 200..1000');
  const checked = checkAreas(menu, width);
  if (checked.issues.length) throw new Error(checked.issues.join('; '));
  const scale = width / menu.size.width;
  const areas = menu.areas.map((a, i) => ({ index: i + 1, path: `/areas/${i}`, x: a.bounds.x * scale, y: a.bounds.y * scale, width: a.bounds.width * scale, height: a.bounds.height * scale }));
  return { calibration: 'unmeasured; geometric estimate only', origin: 'top-left of expanded menu image', units: 'pt (CSS px)', width, imageHeight: menu.size.height * scale,
    chatBarHeight: 50, height: Math.ceil(menu.size.height * scale + 50), areas, warnings: checked.warnings };
}
export function renderDocument(menu, image, width = 430) {
  const checked = checkImage(image, menu);
  if (checked.issues.length) throw new Error(checked.issues.join('; '));
  const l = layout(menu, width);
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'none'; base-uri 'none'; form-action 'none'"><style>
  *{box-sizing:border-box}body{margin:0;font-family:Arial,sans-serif;background:#fff;width:${width}px}
  .menu{position:relative;width:${width}px;height:${l.imageHeight}px}.menu img{display:block;width:100%;height:100%}
  .area{position:absolute;border:1px solid #007868;background:rgba(0,180,150,.18);color:#fff;display:flex;align-items:center;justify-content:center}
  .area span{background:#005b50;border-radius:50%;padding:5px 9px;font-size:16px}.bar{height:50px;display:flex;align-items:center;border-top:1px solid #bbb;background:#fafafa}
  .keyboard{width:50px;text-align:center;color:#555}.label{flex:1;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 14px;color:#222;font-size:16px}
  </style></head><body><div class="menu"><img alt="menu" src="data:image/${checked.format};base64,${image.toString('base64')}">${l.areas.map(a => `<div class="area" style="left:${a.x}px;top:${a.y}px;width:${a.width}px;height:${a.height}px"><span>${a.index}</span></div>`).join('')}</div><div class="bar"><div class="keyboard">⌨</div><div class="label">${escape(menu.chatBarText)} ▾</div></div></body></html>`;
}
export async function main(args = process.argv.slice(2)) {
  let out, boxes;
  try {
    const opts = {};
    for (let i = 1; i < args.length; i += 2) {
      if (!['--image','--device','--width','--scale','--out','--boxes','--boxes-only'].includes(args[i]) || !args[i + 1]) throw new Error('invalid option');
      opts[args[i]] = args[i + 1];
    }
    if (opts['--device'] && opts['--device'] !== 'iphone-430') throw new Error('device must be iphone-430 (uncalibrated)');
    const width = Number(opts['--width'] || 430), scale = Number(opts['--scale'] || 3);
    if (!Number.isFinite(scale) || scale <= 0 || scale > 4) throw new Error('scale must be >0 and <=4');
    const menu = JSON.parse(readFileSync(args[0], 'utf8'));
    const l = layout(menu, width);
    const sourcePaths = [args[0], opts['--image']].filter(Boolean).map(p => resolve(p));
    if (opts['--boxes-only'] && sourcePaths.includes(resolve(opts['--boxes-only']))) throw new Error('output paths must differ from inputs');
    if (opts['--boxes-only'] && (opts['--out'] || opts['--boxes'])) throw new Error('--boxes-only cannot be combined with --out or --boxes');
    if (opts['--boxes-only']) {
      writeFileSync(opts['--boxes-only'], JSON.stringify(l, null, 2) + '\n');
      console.log(`boxes=${resolve(opts['--boxes-only'])} calibration=unmeasured`); return 0;
    }
    if (!opts['--image']) throw new Error('--image required');
    out = opts['--out'] || 'preview.png'; boxes = opts['--boxes'];
    // Avoid an earlier run's screenshot or boxes being mistaken for this run's result.
    const inputs = [resolve(args[0]), resolve(opts['--image'])];
    if ([out, boxes].filter(Boolean).some(p => inputs.includes(resolve(p))) || (boxes && resolve(boxes) === resolve(out))) throw new Error('output paths must differ from inputs and each other');
    rmSync(out, { force: true }); if (boxes) rmSync(boxes, { force: true });
    const html = renderDocument(menu, readFileSync(opts['--image']), width);
    await screenshot(html, { width, height: l.height, scale, out });
    if (boxes) writeFileSync(boxes, JSON.stringify(l, null, 2) + '\n');
    console.log(`preview=${resolve(out)} calibration=unmeasured`); return 0;
  } catch (e) { console.error(`preview=error reason=${e.message}`); return 2; }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
