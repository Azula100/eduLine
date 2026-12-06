import { requireRole, deny } from "@/lib/guard";
import { listMyCourses } from "@/lib/myCourses";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

// Суралцагч: өөрийн хүсэлт, бүртгүүлсэн сургалтууд
export async function GET() {
  try {
    const s = await requireRole(["U", "A", "T"]);
    if (!s) return deny();
    return Response.json(await listMyCourses(s.userID));
  } catch (e) { console.error("MY COURSES:", e); return fail(e); }
}
