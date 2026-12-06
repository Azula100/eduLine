import { confirmQrPayment } from "@/lib/payments";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

// Банк / QPay-ийн callback:  POST /api/payments/qr/callback
//   Header: x-callback-secret: <QR_CALLBACK_SECRET>   Body: { token }
// Жинхэнэ банкны холболтод тухайн банкны баталгаажуулалтыг (signature) энд заавал шалгана.
export async function POST(req) {
  try {
    const secret = process.env.QR_CALLBACK_SECRET;
    if (!secret || req.headers.get("x-callback-secret") !== secret)
      return Response.json({ error: "Эрх хүрэхгүй байна" }, { status: 403 });
    const { token } = await req.json();
    if (!token) return Response.json({ error: "token алга" }, { status: 400 });
    await confirmQrPayment({ token: String(token) });
    return Response.json({ ok: true });
  } catch (e) { console.error("QR CALLBACK:", e); return fail(e); }
}
