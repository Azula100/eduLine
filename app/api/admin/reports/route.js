import { requireRole, deny } from "@/lib/guard";
import { getReport } from "@/lib/reports";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

// Админ, Багш: GET /api/admin/reports?from=2026-11-01&to=2026-11-30
export async function GET(req) {
  try {
    const s = await requireRole(["A", "T"]);
    if (!s) return deny();
    const sp = new URL(req.url).searchParams;
    return Response.json(await getReport(sp.get("from"), sp.get("to")));
  } catch (e) { console.error("REPORT:", e); return fail(e); }
}
