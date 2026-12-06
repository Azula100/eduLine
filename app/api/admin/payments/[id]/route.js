import { requireRole, deny } from "@/lib/guard";
import { cancelPayment, confirmQrPayment } from "@/lib/payments";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

// Админ: хүлээгдэж буй QR төлбөрийг гараар баталгаажуулах
export async function PATCH(_req, { params }) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    const { id } = await params;
    await confirmQrPayment({ payID: Number(id) }, s.userID);
    return Response.json({ ok: true });
  } catch (e) { console.error("PAYMENT CONFIRM:", e); return fail(e); }
}

// Админ: төлбөр цуцлах (түүх хадгалагдана)
export async function DELETE(_req, { params }) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    const { id } = await params;
    await cancelPayment(Number(id), s.userID);
    return Response.json({ ok: true });
  } catch (e) { console.error("PAYMENT CANCEL:", e); return fail(e); }
}
