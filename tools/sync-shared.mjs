// Vendoring keeps either skill independently copyable. Flex's existing CLI remains untouched.
import { readdirSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const check = process.argv.includes('--check');
let mismatch = 0;
for (const skill of ['line-flex-message', 'line-richmenu']) {
  const dir = new URL(`../skills/${skill}/scripts/lib/`, import.meta.url);
  if (!check) mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(new URL('../shared/', import.meta.url)).filter(n => n.endsWith('.mjs'))) {
    const source = readFileSync(new URL(`../shared/${name}`, import.meta.url));
    if (check) {
      try { if (!source.equals(readFileSync(new URL(name, dir)))) throw new Error(); }
      catch { console.error(`shared mismatch: ${skill}/${name}`); mismatch++; }
    } else writeFileSync(new URL(name, dir), source);
  }
}
if (check) console.log(`shared copies: ${mismatch ? 'FAIL' : 'match'}`);
process.exitCode = mismatch ? 1 : 0;
