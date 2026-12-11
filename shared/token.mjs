import { execFileSync } from 'node:child_process';

// Same precedence and store names as Flex validate.sh; never put a token in argv or diagnostics.
export function loadToken(env = process.env, run = execFileSync) {
  if (env.LINE_VALIDATE_TOKEN) return env.LINE_VALIDATE_TOKEN;
  if (env.LINE_VALIDATE_NO_STORE === '1') return '';
  for (const [cmd, args] of [
    ['op', ['read', env.LINE_VALIDATE_OP_REF || 'op://Dev/line-validate/credential']],
    ['security', ['find-generic-password', '-s', 'line-validate', '-w']],
  ]) {
    try {
      const token = run(cmd, args, { env, encoding: 'utf8', timeout: 10000, stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      if (token) return token;
    } catch { /* Unavailable or locked store: continue without exposing its output. */ }
  }
  return '';
}
