import { requireRole, deny } from "@/lib/guard";
import { setUserRole, deleteUser } from "@/lib/users";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

export async function PATCH(req, { params }) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    const { id } = await params;
    const { role } = await req.json();
    await setUserRole(Number(id), String(role), s.userID);
    return Response.json({ ok: true });
  } catch (e) { console.error("USER ROLE:", e); return fail(e); }
}

// Админ, Багш: суралцагч устгах. Админ, багшийг зөвхөн Админ устгана.
export async function DELETE(_req, { params }) {
  try {
    const s = await requireRole(["A", "T"]);
    if (!s) return deny();
    const isAdmin = !!(await requireRole(["A"]));
    const { id } = await params;
    await deleteUser(Number(id), s.userID, isAdmin);
    return Response.json({ ok: true });
  } catch (e) { console.error("USER DELETE:", e); return fail(e); }
}