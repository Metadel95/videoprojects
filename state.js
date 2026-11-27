import { put, get } from '@vercel/blob';
import { authed, json, wrap } from './_auth.js';

const PATH = 'state/app.json';

async function read() {
  const r = await get(PATH, { access: 'private', useCache: false }); // always the latest version
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text());
}

export default wrap(async function handler(request) {
  if (!authed(request)) return json({ error: 'Unauthorized' }, 401);

  if (request.method === 'GET') return json((await read()) || { rev: 0, data: null });

  if (request.method === 'PUT') {
    const { rev, data } = await request.json();
    const cur = await read();
    // Refuse to overwrite newer data (e.g. saved from another device or tab).
    if ((cur?.rev ?? 0) !== rev) return json({ error: 'Out of date', rev: cur?.rev ?? 0 }, 409);
    const next = { rev: rev + 1, data };
    await put(PATH, JSON.stringify(next), {
      access: 'private', contentType: 'application/json', allowOverwrite: true, addRandomSuffix: false,
    });
    return json({ rev: next.rev });
  }
  return json({ error: 'Method not allowed' }, 405);
});
