import { get } from '@vercel/blob';
import { createHash, timingSafeEqual } from 'node:crypto';

export const NAME_RE = /^[A-Za-z0-9_]{3,16}$/;
export const MAX_SCORE = 5000;

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export const userKey = (name) => 'users/' + name.toLowerCase() + '.json';
export const hashToken = (t) => createHash('sha256').update(String(t)).digest('hex');

export function tokenMatches(token, hash) {
  const a = Buffer.from(hashToken(token), 'hex');
  const b = Buffer.from(String(hash), 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function readUser(key) {
  const r = await get(key, { access: 'private', useCache: false });
  if (!r || r.statusCode !== 200) return null;
  return JSON.parse(await new Response(r.stream).text());
}
