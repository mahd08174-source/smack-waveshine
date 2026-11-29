import { put } from '@vercel/blob';
import { json, NAME_RE, MAX_SCORE, userKey, readUser, tokenMatches } from './_lib.js';

export async function POST(request) {
  let b;
  try { b = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  const { name, token } = b || {};
  const score = Number(b && b.score), hits = Number(b && b.hits), combo = Number(b && b.combo);
  if (typeof name !== 'string' || !NAME_RE.test(name) || typeof token !== 'string') return json({ error: 'bad request' }, 400);
  if (![score, hits, combo].every(Number.isInteger) || score < 0 || hits < 0 || combo < 0 || score > MAX_SCORE) {
    return json({ error: 'invalid score' }, 400);
  }
  try {
    const key = userKey(name);
    const user = await readUser(key);
    if (!user || !tokenMatches(token, user.tokenHash)) return json({ error: 'not allowed' }, 403);
    if (score <= user.score) return json({ updated: false, best: user.score });
    await put(
      key,
      JSON.stringify({ ...user, score, hits, combo, updatedAt: new Date().toISOString() }),
      { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: true }
    );
    return json({ updated: true, best: score });
  } catch (e) {
    console.error('score failed', e);
    return json({ error: 'server error, try again' }, 500);
  }
}
