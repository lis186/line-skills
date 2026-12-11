#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadToken } from './lib/token.mjs';
import { allowedBase, validateObject } from './lib/line-api.mjs';
export { validateObject as validateRichMenu } from './lib/line-api.mjs';
export async function main(args = process.argv.slice(2), env = process.env) {
  const base = env.LINE_VALIDATE_BASE || 'https://api.line.me';
  let result;
  if (!allowedBase(base)) result = { valid: 'error', reason: 'base URL rejected' };
  else {
    const token = loadToken(env);
    if (!token) result = env.LINE_VALIDATE_REQUIRED === '1'
      ? { valid: 'error', reason: 'token required' } : { valid: 'skipped', reason: 'no token; LINE acceptance NOT verified' };
    else {
      try {
        const menu = JSON.parse(readFileSync(args[0], 'utf8'));
        result = await validateObject(menu, token, { base });
      } catch { result = { valid: 'error', reason: 'usage: validate.mjs richmenu.json (must be JSON)' }; }
    }
  }
  console.log(`valid=${result.valid} ${JSON.stringify(result)}`);
  return result.valid === 'no' ? 1 : result.valid === 'error' ? 2 : 0;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
