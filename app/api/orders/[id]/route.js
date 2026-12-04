import { requireRole, deny } from "@/lib/guard";
import { cancelOrder, changeOrderStatus, deleteOrder } from "@/lib/orders";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

// Админ, Багш: хүсэлт батлах / татгалзах   { status: "approved" | "rejected" }
export async function PATCH(req, { params }) {
  try {
    const s = await requireRole(["A", "T"]);
    if (!s) return deny();
    const { id } = await params;
    const { status } = await req.json();
    if (!["approved", "rejected"].includes(String(status).toLowerCase()))
      return Response.json({ error: "Төлөв буруу байна" }, { status: 400 });
    await changeOrderStatus(Number(id), status, s.userID);
    return Response.json({ ok: true });
  } catch (e) { console.error("ORDER STATUS:", e); return fail(e); }
}

export async function DELETE(_req, { params }) {
  try {
    const s = await requireRole(["A", "T", "U"]);
    if (!s) return deny();
    const { id } = await params;

    // Админ/Багш: rejected хүсэлт устгана. Суралцагч: өөрийн pending хүсэлтээ цуцална.
    const isStaff = !!(await requireRole(["A", "T"]));
    if (isStaff) await deleteOrder(Number(id));
    else await cancelOrder(Number(id), s.userID);

    return Response.json({ ok: true });
  } catch (e) { console.error("ORDER DELETE:", e); return fail(e); }
}