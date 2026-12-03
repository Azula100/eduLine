import { requireRole, deny } from "@/lib/guard";
import { checkZarlal, editZarlal, setZarlalStatus, delZarlal } from "@/lib/zarlal";

const fail = (e) => {
  console.error("ZARLAL:", e);
  if (e.code === "ER_NO_REFERENCED_ROW_2")
    return Response.json({ error: "Сонгосон анги олдсонгүй" }, { status: 400 });
  return Response.json({ error: "Серверийн алдаа: " + e.message }, { status: 500 });
};

// Зарлал засах
export async function PUT(req, { params }) {
  try {
    const s = await requireRole(["A", "T"]); if (!s) return deny();
    const { id } = await params;
    const b = await req.json();
    const err = checkZarlal(b);
    if (err) return Response.json({ error: err }, { status: 400 });
    const n = await editZarlal(Number(id), b);
    return n ? Response.json({ ok: true })
             : Response.json({ error: "Зарлал олдсонгүй" }, { status: 404 });
  } catch (e) { return fail(e); }
}

// Идэвхтэй / идэвхгүй болгох   { status: 1 | 0 }
export async function PATCH(req, { params }) {
  try {
    const s = await requireRole(["A", "T"]); if (!s) return deny();
    const { id } = await params;
    const { status } = await req.json();
    await setZarlalStatus(Number(id), status);
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}

// Зарлал устгах
export async function DELETE(_req, { params }) {
  try {
    const s = await requireRole(["A", "T"]); if (!s) return deny();
    const { id } = await params;
    await delZarlal(Number(id));
    return Response.json({ ok: true });
  } catch (e) { return fail(e); }
}
