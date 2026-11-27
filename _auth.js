import { createHmac, timingSafeEqual } from 'node:crypto';

// Session token derived from APP_PASSWORD: changing the password logs everyone out.
export const token = () =>
  createHmac('sha256', process.env.APP_PASSWORD || '').update('per-second-session').digest('hex');

export function authed(request) {
  if (!process.env.APP_PASSWORD) return false;
  const m = /(?:^|;\s*)ps_session=([a-f0-9]+)/.exec(request.headers.get('cookie') || '');
  if (!m) return false;
  const a = Buffer.from(m[1]), b = Buffer.from(token());
  return a.length === b.length && timingSafeEqual(a, b);
}

export const json = (obj, status = 200, headers = {}) =>
  new Response(JSON.stringify(obj), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
