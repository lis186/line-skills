#!/usr/bin/env node
// Compare supplied measurements only; there are no built-in rich menu calibration values yet.
import { readFileSync } from 'node:fs';
import { compareMeasurements } from '../scripts/lib/device.mjs';
try {
  if (!process.argv[2] || !process.argv[3]) throw new Error();
  const actual = JSON.parse(readFileSync(process.argv[2], 'utf8'));
  const expected = JSON.parse(readFileSync(process.argv[3], 'utf8'));
  if (!expected || typeof expected !== 'object' || !Object.keys(expected).length) throw new Error();
  const results = compareMeasurements(actual, expected);
  console.log(JSON.stringify({ calibration: 'user-supplied measurements only', results }, null, 2));
  process.exitCode = results.every(r => r.pass) ? 0 : 1;
} catch { console.error('uncalibrated: supply actual.json expected.json numeric measurements'); process.exitCode = 2; }
