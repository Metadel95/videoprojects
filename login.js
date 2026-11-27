import { createHmac, timingSafeEqual } from 'node:crypto';
import { token, json, wrap } from './_auth.js';

export default wrap(async function handler(request) {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const { password = '' } = await request.json().catch(() => ({}));
  const given = createHmac('sha256', String(password)).update('per-second-session').digest('hex');
  const ok = process.env.APP_PASSWORD && timingSafeEqual(Buffer.from(given), Buffer.from(token()));
  if (!ok) return json({ error: 'Wrong password' }, 401);
  return json({ ok: true }, 200, {
    'Set-Cookie': `ps_session=${token()}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`,
  });
});
