import { put } from '@vercel/blob';
import { randomBytes } from 'node:crypto';
import { json, NAME_RE, userKey, hashToken } from './_lib.js';

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return json({ error: 'bad request' }, 400); }
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  if (!NAME_RE.test(name)) {
    return json({ error: 'use 3 to 16 letters, numbers or underscores' }, 400);
  }
  const token = randomBytes(24).toString('hex');
  const now = new Date().toISOString();
  try {
    await put(
      userKey(name),
      JSON.stringify({ name, tokenHash: hashToken(token), score: 0, hits: 0, combo: 0, createdAt: now, updatedAt: now }),
      { access: 'private', contentType: 'application/json', addRandomSuffix: false, allowOverwrite: false }
    );
  } catch (e) {
    if (/already exists/i.test(String(e && e.message))) return json({ error: 'that username is taken' }, 409);
    console.error('claim failed', e);
    return json({ error: 'server error, try again' }, 500);
  }
  return json({ name, token });
}
