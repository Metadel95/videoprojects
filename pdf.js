import { put, get } from '@vercel/blob';
import { authed, json, wrap } from './_auth.js';

export default wrap(async function handler(request) {
  if (!authed(request)) return json({ error: 'Unauthorized' }, 401);
  const url = new URL(request.url);

  if (request.method === 'POST') {
    const name = (url.searchParams.get('name') || 'report.pdf').replace(/[^\w.-]/g, '_').slice(0, 80);
    const body = await request.arrayBuffer();
    if (!body.byteLength || body.byteLength > 4_000_000) return json({ error: 'Bad file size' }, 413); // Vercel body limit ≈ 4.5 MB
    const blob = await put(`reports/${name}`, body, {
      access: 'private', contentType: 'application/pdf', addRandomSuffix: true,
    });
    return json({ pathname: blob.pathname });
  }

  if (request.method === 'GET') {
    const path = url.searchParams.get('path') || '';
    if (!/^reports\/[\w.-]+$/.test(path)) return json({ error: 'Bad path' }, 400);
    const r = await get(path, { access: 'private' });
    if (!r || r.statusCode !== 200) return new Response('Not found', { status: 404 });
    return new Response(r.stream, {
      headers: { 'Content-Type': 'application/pdf', 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'private, no-store' },
    });
  }
  return json({ error: 'Method not allowed' }, 405);
});
