// Password hashing and signed session cookies, using only node:crypto.
import crypto from 'node:crypto';

const SESSION_COOKIE = 'porchlight_session';
const SESSION_DAYS = 7;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  const [scheme, salt, hash] = String(stored || '').split(':');
  if (scheme !== 'scrypt' || !salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = crypto.scryptSync(String(password), salt, expected.length);
  return crypto.timingSafeEqual(actual, expected);
}

// Set SESSION_SECRET in production. Without it a random secret is made per
// server process, so restarting the server signs everyone out.
function secret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET;
  globalThis.__porchlightSessionSecret ||= crypto.randomBytes(32).toString('hex');
  return globalThis.__porchlightSessionSecret;
}

const sign = (value) => crypto.createHmac('sha256', secret()).update(value).digest('base64url');

export function createSessionToken(userId, now = Date.now()) {
  const payload = `${userId}.${now + SESSION_DAYS * 86400000}`;
  return `${payload}.${sign(payload)}`;
}

// Returns the user id from a valid, unexpired token, otherwise null.
export function readSessionToken(token, now = Date.now()) {
  const [userId, expires, signature] = String(token || '').split('.');
  if (!userId || !expires || !signature) return null;
  const expected = Buffer.from(sign(`${userId}.${expires}`));
  const actual = Buffer.from(signature);
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  return Number(expires) > now ? userId : null;
}

export function sessionFromRequest(request) {
  const cookies = request.headers.get('cookie') || '';
  const match = cookies.split(/;\s*/).find((part) => part.startsWith(`${SESSION_COOKIE}=`));
  return readSessionToken(match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : null);
}

function cookieAttributes(request, maxAge) {
  const secure = new URL(request.url).protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';
  return `Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? '; Secure' : ''}`;
}

export const sessionCookie = (request, token) => `${SESSION_COOKIE}=${token}; ${cookieAttributes(request, SESSION_DAYS * 86400)}`;
export const clearedSessionCookie = (request) => `${SESSION_COOKIE}=; ${cookieAttributes(request, 0)}`;
