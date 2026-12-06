import { requireRole, deny } from "@/lib/guard";
import { listTeachers, createTeacher } from "@/lib/teachers";
const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

export async function GET() {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    return Response.json(await listTeachers());
  } catch (e) { console.error("TEACHERS LIST:", e); return fail(e); }
}

export async function POST(req) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    await createTeacher(await req.json());
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) { console.error("TEACHER CREATE:", e); return fail(e); }
}