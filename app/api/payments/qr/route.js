import { requireRole, deny } from "@/lib/guard";
import { createQrPayment, qrStatus, myBalances } from "@/lib/payments";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

// Суралцагч: өөрийн төлбөрийн тооцоо   GET /api/payments/qr            (жагсаалт)
//                                       GET /api/payments/qr?payID=7   (QR-ийн төлөв)
export async function GET(req) {
  try {
    const s = await requireRole(["U"]);
    if (!s) return deny();
    const payID = new URL(req.url).searchParams.get("payID");
    if (payID) return Response.json(await qrStatus(Number(payID), s.userID));
    return Response.json(await myBalances(s.userID));
  } catch (e) { console.error("QR GET:", e); return fail(e); }
}

// Суралцагч: төлсөн гэж мэдэгдэх  { orderID, amount? }  (amount байхгүй бол бүх үлдэгдэл)
export async function POST(req) {
  try {
    const s = await requireRole(["U"]);
    if (!s) return deny();
    const { orderID, amount } = await req.json();
    if (!Number.isInteger(Number(orderID)))
      return Response.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
    const p = await createQrPayment(Number(orderID), s.userID, amount);
    return Response.json(p, { status: 201 });
  } catch (e) { console.error("QR CREATE:", e); return fail(e); }
}