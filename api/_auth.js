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

// Runs a (Request) => Response handler whether Vercel passes a web Request or Node's (req, res).
export const wrap = fn => async (req, res) => {
  const fail = e => { console.error(e); return json({ error: String(e?.message || e) }, 500); };
  if (!res) { try { return await fn(req); } catch (e) { return fail(e); } }
  let out;
  try {
    const chunks = [];
    if (!['GET', 'HEAD'].includes(req.method)) for await (const c of req) chunks.push(c);
    const url = `https://${req.headers.host}${req.url}`;
    out = await fn(new Request(url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }));
  } catch (e) { out = fail(e); }
  res.statusCode = out.status;
  out.headers.forEach((v, k) => res.setHeader(k, v));
  res.end(Buffer.from(await out.arrayBuffer()));
};
