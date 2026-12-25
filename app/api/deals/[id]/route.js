import { getDb } from '../../../../lib/server/runtime.js';
import * as service from '../../../../lib/server/service.js';
import { errorResponse, readJson } from '../../../../lib/server/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const db = getDb();
    const user = service.userFromRequest(db, request);
    const { id } = await params;
    const deal = service.getDealForUser(db, user, id);
    return Response.json({ deal });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const db = getDb();
    const user = service.userFromRequest(db, request);
    const { id } = await params;
    const body = await readJson(request);
    if (!body) return Response.json({ error: 'Send valid JSON.' }, { status: 400 });
    const deal = service.applyDealAction(db, user, id, body);
    return Response.json({ deal });
  } catch (error) {
    return errorResponse(error);
  }
}
