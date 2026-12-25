import dbRuntime from '../../../lib/server/runtime.js';
import service from '../../../lib/server/service.js';
import http from '../../../lib/server/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request) {
  try {
    const user = service.userFromRequest(request);
    const deals = service.listDealsForUser(dbRuntime.getDb(), user);
    return Response.json({ user, deals });
  } catch (error) {
    return http.errorResponse(error);
  }
}

export async function POST(request) {
  try {
    const user = service.userFromRequest(request);
    const body = await http.readJson(request);
    if (!body) return Response.json({ error: 'Send valid JSON.' }, { status: 400 });
    const deal = service.createDeal(dbRuntime.getDb(), user, body);
    return Response.json({ deal }, { status: 201 });
  } catch (error) {
    return http.errorResponse(error);
  }
}
