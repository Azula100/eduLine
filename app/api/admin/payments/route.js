import { requireRole, deny } from "@/lib/guard";
import { listBalances, listPayments, registerPayment } from "@/lib/payments";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

// Админ: төлбөрийн тооцоо   GET /api/admin/payments?q=...   эсвэл ?orderID=5 (түүх)
export async function GET(req) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    const sp = new URL(req.url).searchParams;
    if (sp.get("orderID")) return Response.json(await listPayments(Number(sp.get("orderID"))));
    return Response.json(await listBalances(sp.get("q") || ""));
  } catch (e) { console.error("PAYMENTS LIST:", e); return fail(e); }
}

// Админ: төлбөр бүртгэх  { orderID, amount, method: "cash" | "transfer", note }
export async function POST(req) {
  try {
    const s = await requireRole(["A"]);
    if (!s) return deny();
    const b = await req.json();
    if (!Number.isInteger(Number(b.orderID)))
      return Response.json({ error: "Хүсэлт буруу байна" }, { status: 400 });
    await registerPayment({ ...b, orderID: Number(b.orderID) }, s.userID);
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) { console.error("PAYMENT ADD:", e); return fail(e); }
}
