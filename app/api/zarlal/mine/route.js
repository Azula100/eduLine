import { getSession } from "@/lib/session";
import { listVisibleZarlal } from "@/lib/zarlal";

// Зочин, суралцагч, багш, админ: өөрт зөвшөөрөгдсөн идэвхтэй зарлал
// Шүүлтийг сервер дээр хийнэ (TC-10)
export async function GET() {
  try {
    const s = await getSession();
    return Response.json(await listVisibleZarlal(s));
  } catch (e) {
    console.error("ZARLAL MINE:", e);
    return Response.json({ error: "Серверийн алдаа: " + e.message }, { status: 500 });
  }
}
