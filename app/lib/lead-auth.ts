import 'server-only';
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { database } from './lead-store';

const production = process.env.NODE_ENV === 'production';
const cookie = production ? '__Host-xbit-inbox' : 'xbit-inbox';
const lifetime = 8 * 60 * 60;

export function reply(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}

export function sameOrigin(request: NextRequest) {
  const protocol = process.env.RAILWAY_ENVIRONMENT_ID ? 'https:' : request.nextUrl.protocol;
  return request.headers.get('origin') === protocol + '//' + request.headers.get('host');
}

function adminKey() {
  const key = process.env.LEADS_ADMIN_KEY?.trim();
  if (!key || key.length < 32) throw new Error('Inbox sign-in is unavailable');
  return key;
}

function digest(token: string) {
  // Rotating the operator key also revokes all previously issued sessions.
  return createHmac('sha256', adminKey()).update(token).digest('hex');
}

export function signIn(key: string) {
  const hash = (value: string) => createHash('sha256').update(value).digest();
  if (!timingSafeEqual(hash(key.trim()), hash(adminKey()))) {
    return reply({ error: 'Check your access key and try again.' }, 401);
  }
  const token = randomBytes(32).toString('hex');
  const db = database();
  db.prepare('DELETE FROM sessions WHERE expiresAt <= ?').run(Date.now());
  db.prepare('INSERT INTO sessions VALUES (?, ?)').run(digest(token), Date.now() + lifetime * 1000);
  const response = reply({ ok: true });
  response.cookies.set(cookie, token, {
    httpOnly: true, sameSite: 'strict', secure: production, path: '/', maxAge: lifetime,
  });
  return response;
}

export function isSignedIn(request: NextRequest) {
  const token = request.cookies.get(cookie)?.value;
  return !!token && !!database().prepare('SELECT 1 FROM sessions WHERE digest = ? AND expiresAt > ?')
    .get(digest(token), Date.now());
}

export function signOut(request: NextRequest) {
  const token = request.cookies.get(cookie)?.value;
  if (token) database().prepare('DELETE FROM sessions WHERE digest = ?').run(digest(token));
  const response = reply({ ok: true });
  response.cookies.set(cookie, '', {
    httpOnly: true, sameSite: 'strict', secure: production, path: '/', maxAge: 0,
  });
  return response;
}

export function unavailable() {
  console.error('Inbox unavailable. Check the admin key and lead database.');
  return reply({ error: 'The inbox is unavailable. Please try again shortly.' }, 503);
}
