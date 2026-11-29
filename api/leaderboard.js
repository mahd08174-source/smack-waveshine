import { list } from '@vercel/blob';
import { json, readUser } from './_lib.js';

export async function GET(request) {
  try {
    const me = (new URL(request.url).searchParams.get('name') || '').toLowerCase();
    const keys = [];
    let cursor;
    do {
      const page = await list({ prefix: 'users/', limit: 1000, cursor });
      page.blobs.forEach((x) => keys.push(x.pathname));
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor && keys.length < 5000);

    const users = (await Promise.all(keys.map((k) => readUser(k).catch(() => null))))
      .filter((u) => u && u.score > 0)
      .sort((a, b) => b.score - a.score || (a.updatedAt < b.updatedAt ? -1 : 1));

    const entries = users.slice(0, 25).map((u) => ({ name: u.name, score: u.score, combo: u.combo, hits: u.hits }));
    const idx = me ? users.findIndex((u) => u.name.toLowerCase() === me) : -1;
    return json({ entries, total: users.length, you: idx >= 0 ? { rank: idx + 1, score: users[idx].score } : null });
  } catch (e) {
    console.error('leaderboard failed', e);
    return json({ error: 'server error' }, 500);
  }
}
