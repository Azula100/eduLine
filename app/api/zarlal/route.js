import { requireRole, deny } from "@/lib/guard";
import { listZarlal, checkZarlal, addZarlal } from "@/lib/zarlal";

const fail = (e) => {
  console.error("ZARLAL:", e);
  if (e.code === "ER_NO_REFERENCED_ROW_2")
    return Response.json({ error: "Сонгосон анги олдсонгүй" }, { status: 400 });
  return Response.json({ error: "Серверийн алдаа: " + e.message }, { status: 500 });
};

// Админ, Багш: бүх зарлалын жагсаалт
export async function GET() {
  try {
    const s = await requireRole(["A", "T"]); if (!s) return deny();
    return Response.json(await listZarlal());
  } catch (e) { return fail(e); }
}

// Админ, Багш: зарлал нэмэх
export async function POST(req) {
  try {
    const s = await requireRole(["A", "T"]); if (!s) return deny();
    const b = await req.json();
    const err = checkZarlal(b);
    if (err) return Response.json({ error: err }, { status: 400 });
    await addZarlal(b, s.userID);
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) { return fail(e); }
}
