#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { sizeIssues } from './check-areas.mjs';
export function sniff(buf) {
  if (buf.length >= 33 && buf.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10])) && buf.readUInt32BE(8) === 13 && buf.toString('ascii', 12, 16) === 'IHDR') {
    return { format: 'png', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
  }
  if (buf.length >= 4 && buf[0] === 255 && buf[1] === 216) {
    let p = 2;
    while (p < buf.length) {
      if (buf[p++] !== 255) break;
      while (buf[p] === 255) p++;
      const marker = buf[p++];
      if (marker === 0xda || marker === 0xd9 || marker === undefined) break;
      if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      if (p + 2 > buf.length) break;
      const len = buf.readUInt16BE(p);
      if (len < 2 || p + len > buf.length) break;
      if ([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)) {
        if (len < 8 || buf[p + 7] < 1 || len !== 8 + 3 * buf[p + 7]) break;
        return { format: 'jpeg', height: buf.readUInt16BE(p + 3), width: buf.readUInt16BE(p + 5) };
      }
      p += len;
    }
  }
  throw new Error('unsupported or truncated PNG/JPEG header');
}
export function checkImage(buf, menu) {
  const issues = [], warnings = ['Header checks only: image decoding/integrity is not verified.'];
  let info;
  try { info = sniff(buf); } catch { return { issues: ['unsupported or truncated PNG/JPEG header'], warnings }; }
  // Official docs say 1 MB without defining byte convention. Use conservative decimal MB.
  if (buf.length > 1_000_000) issues.push('image exceeds conservative 1 MB (1,000,000 bytes)');
  issues.push(...sizeIssues(info));
  if (info.width !== menu?.size?.width || info.height !== menu?.size?.height) issues.push('image dimensions differ from menu.size (local consistency check)');
  return { ...info, bytes: buf.length, issues, warnings };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { const result = checkImage(readFileSync(process.argv[2]), JSON.parse(readFileSync(process.argv[3], 'utf8'))); console.log(JSON.stringify(result, null, 2)); process.exitCode = result.issues.length ? 1 : 0; }
  catch { console.error('image=error reason=usage: check-image.mjs menu.png richmenu.json'); process.exitCode = 2; }
}
