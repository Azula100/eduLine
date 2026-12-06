import { requireRole, deny } from "@/lib/guard";
import { listUsers } from "@/lib/users";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });
export async function GET(req) {
  try {
    const sp = new URL(req.url).searchParams;
    const kind = sp.get("kind") === "staff" ? "staff" : "students";
    const s = await requireRole(kind === "staff" ? ["A"] : ["A", "T"]);
    if (!s) return deny();
    return Response.json(await listUsers(kind, sp.get("q") || ""));
  } catch (e) { console.error("USERS LIST:", e); return fail(e); }
}