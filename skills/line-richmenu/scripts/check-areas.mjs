#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
export function sizeIssues(size) {
  if (!size || !Number.isInteger(size.width) || !Number.isInteger(size.height)) return ['size must contain integer width/height'];
  return size.width < 800 || size.width > 2500 || size.height < 250 || size.width / size.height < 1.45
    ? ['size: width 800..2500, height >=250, width/height >=1.45 required'] : [];
}
export function checkAreas(menu, deviceWidth = 430) {
  const issues = [], warnings = [];
  if (!menu || typeof menu !== 'object' || Array.isArray(menu)) return { issues: ['menu must be an object'], warnings };
  issues.push(...sizeIssues(menu.size));
  if (typeof menu.selected !== 'boolean') issues.push('selected must be boolean');
  for (const [field, max] of [['name', 300], ['chatBarText', 14]]) {
    if (typeof menu[field] !== 'string') issues.push(`${field} must be a string`);
    else if ([...menu[field]].length > max) issues.push(`${field} exceeds ${max} characters`);
    else if (menu[field].length > max) warnings.push(`${field}: Unicode counting ambiguous; confirm with LINE validate`);
  }
  if (!Array.isArray(menu.areas)) return { issues: [...issues, 'areas must be an array'], warnings };
  if (menu.areas.length > 20) issues.push('areas exceeds 20');
  // Bound work even on hostile input. Preview refuses issues; API remains the authoritative action validator.
  const rects = [];
  for (const [i, area] of menu.areas.slice(0, 21).entries()) {
    const b = area?.bounds;
    if (!b || !['x', 'y', 'width', 'height'].every(k => Number.isInteger(b[k]) && b[k] <= 2147483647 && b[k] >= (k === 'x' || k === 'y' ? 0 : 1))) {
      issues.push(`areas[${i}].bounds: integer x/y >=0, width/height >=1 (int32) required`); continue;
    }
    if (b.x + b.width > menu.size?.width || b.y + b.height > menu.size?.height) issues.push(`areas[${i}] outside size`);
    if (!area.action || typeof area.action !== 'object' || Array.isArray(area.action) || typeof area.action.type !== 'string') issues.push(`areas[${i}].action object/type required`);
    if (Math.min(b.width, b.height) * deviceWidth / menu.size?.width < 44) warnings.push(`areas[${i}] touch target below 44pt at width ${deviceWidth} (heuristic)`);
    for (const [j, prev] of rects) if (b.x < prev.x + prev.width && b.x + b.width > prev.x && b.y < prev.y + prev.height && b.y + b.height > prev.y) warnings.push(`areas[${j}] overlaps areas[${i}] (design warning, not official rejection)`);
    rects.push([i, b]);
  }
  return { issues, warnings };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { const result = checkAreas(JSON.parse(readFileSync(process.argv[2], 'utf8'))); console.log(JSON.stringify(result, null, 2)); process.exitCode = result.issues.length ? 1 : 0; }
  catch { console.error('areas=error reason=usage: check-areas.mjs richmenu.json'); process.exitCode = 2; }
}
