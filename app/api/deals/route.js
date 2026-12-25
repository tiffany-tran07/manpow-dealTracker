import { getDb } from '../../../lib/server/runtime.js';
import * as service from '../../../lib/server/service.js';
import { errorResponse, readJson } from '../../../lib/server/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const db = getDb();
    const user = service.userFromRequest(db, request);
    const deals = service.listDealsForUser(db, user);
    return Response.json({ user, deals });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const db = getDb();
    const user = service.userFromRequest(db, request);
    const body = await readJson(request);
    if (!body) return Response.json({ error: 'Send valid JSON.' }, { status: 400 });
    const deal = service.createDeal(db, user, body);
    return Response.json({ deal }, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
