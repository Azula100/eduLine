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

// Сурагч (U): өөрийн pending хүсэлтийг цуцлах
// Админ, Багш (A, T): rejected хүсэлтийг устгах
export async function DELETE(_req, { params }) {
  try {
    const s = await requireRole(["U", "A", "T"]);
    if (!s) return deny();
    const { id } = await params;
    if (s.userStatus === "U") await cancelOrder(Number(id), s.userID);
    else await deleteOrder(Number(id));
    return Response.json({ ok: true });
  } catch (e) { console.error("ORDER DELETE:", e); return fail(e); }
}