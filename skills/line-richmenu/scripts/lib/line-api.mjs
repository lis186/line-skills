export function allowedBase(base) {
  if (base === 'https://api.line.me') return true;
  if (!/^http:\/\/127\.0\.0\.1:[0-9]+$/.test(base)) return false;
  const port = Number(base.split(':').at(-1));
  return port >= 1 && port <= 65535;
}

// Official verdicts only. Do not follow redirects carrying Authorization to another host.
export async function validateObject(menu, token, { base = 'https://api.line.me', fetcher = fetch } = {}) {
  if (!allowedBase(base)) return { valid: 'error', reason: 'base URL rejected' };
  if (!token) return { valid: 'skipped', reason: 'no token; LINE acceptance NOT verified' };
  try {
    const response = await fetcher(`${base}/v2/bot/richmenu/validate`, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(menu),
    });
    const body = JSON.parse(await response.text());
    const object = body !== null && typeof body === 'object' && !Array.isArray(body);
    if (response.status === 200 && object && Object.keys(body).length === 0) return { valid: 'yes' };
    if (response.status === 400 && object && typeof body.message === 'string') {
      // Remote text may echo secrets or contain terminal escapes. Emit only typed, redacted fields.
      const clean = s => String(s).split(token).join('[REDACTED]').replace(/[\x00-\x1f\x7f]/g, ' ');
      return { valid: 'no', http: 400, message: clean(body.message), details: Array.isArray(body.details)
        ? body.details.filter(d => d && typeof d.message === 'string').map(d => ({ message: clean(d.message), property: typeof d.property === 'string' ? clean(d.property) : '?' })) : [] };
    }
    return { valid: 'error', http: response.status, reason: 'unexpected LINE response' };
  } catch { return { valid: 'error', reason: 'request failed or response was not JSON' }; }
}
