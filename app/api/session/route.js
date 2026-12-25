import { getDb } from '../../../lib/server/runtime.js';
import * as service from '../../../lib/server/service.js';
import { errorResponse, readJson } from '../../../lib/server/http.js';
import { clearedSessionCookie, createSessionToken, sessionCookie } from '../../../lib/server/auth.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Who is signed in.
export async function GET(request) {
  try {
    return Response.json({ user: service.userFromRequest(getDb(), request) });
  } catch (error) {
    return errorResponse(error);
  }
}

// Sign in with { email, password }.
export async function POST(request) {
  try {
    const body = await readJson(request);
    if (!body) return Response.json({ error: 'Send valid JSON.' }, { status: 400 });
    const user = service.signIn(getDb(), body);
    return Response.json({ user }, { headers: { 'set-cookie': sessionCookie(request, createSessionToken(user.id)) } });
  } catch (error) {
    return errorResponse(error);
  }
}

// Sign out.
export async function DELETE(request) {
  return new Response(null, { status: 204, headers: { 'set-cookie': clearedSessionCookie(request) } });
}
