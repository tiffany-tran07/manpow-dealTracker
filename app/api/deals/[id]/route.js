import dbRuntime from '../../../../lib/server/runtime.js';
import service from '../../../../lib/server/service.js';
import http from '../../../../lib/server/http.js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  try {
    const user = service.userFromRequest(request);
    const { id } = await params;
    const deal = service.getDealForUser(dbRuntime.getDb(), user, id);
    return Response.json({ deal });
  } catch (error) {
    return http.errorResponse(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const user = service.userFromRequest(request);
    const { id } = await params;
    const body = await http.readJson(request);
    if (!body) return Response.json({ error: 'Send valid JSON.' }, { status: 400 });
    const deal = service.applyDealAction(dbRuntime.getDb(), user, id, body);
    return Response.json({ deal });
  } catch (error) {
    return http.errorResponse(error);
  }
}
