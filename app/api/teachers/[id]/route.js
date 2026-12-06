import { requireRole, deny } from "@/lib/guard";
import { updateTeacher, setTeacherActive, deleteTeacher } from "@/lib/teachers";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

export async function PUT(req, { params }) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    const { id } = await params;
    await updateTeacher(Number(id), await req.json());
    return Response.json({ ok: true });
  } catch (e) { console.error("TEACHER UPDATE:", e); return fail(e); }
}

// Идэвхтэй / идэвхгүй болгох   { isActive: true | false }
export async function PATCH(req, { params }) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    const { id } = await params;
    const { isActive } = await req.json();
    await setTeacherActive(Number(id), !!isActive);
    return Response.json({ ok: true });
  } catch (e) { console.error("TEACHER ACTIVE:", e); return fail(e); }
}

export async function DELETE(_req, { params }) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    const { id } = await params;
    await deleteTeacher(Number(id), s.userID);
    return Response.json({ ok: true });
  } catch (e) { console.error("TEACHER DELETE:", e); return fail(e); }
}