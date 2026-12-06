import { requireRole, deny } from "@/lib/guard";
import { listAllOrders } from "@/lib/orders";

// Админ, Багш: бүх хүсэлтийн жагсаалт   GET /api/admin/orders?status=pending
export async function GET(req) {
  try {
    const s = await requireRole(["A", "T"]);
    if (!s) return deny();
    const status = new URL(req.url).searchParams.get("status") || "";
    return Response.json(await listAllOrders(status));
  } catch (e) {
    console.error("ADMIN ORDERS LIST:", e);
    return Response.json({ error: "Серверийн алдаа: " + e.message }, { status: 500 });
  }
}