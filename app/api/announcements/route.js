import { requireRole, deny } from "@/lib/guard";
import { listNotices, listCourseOptions, createAnnouncement } from "@/lib/announcements";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

// Нэвтрээгүй хүн ч (зөвхөн ALL зарлал) үзнэ
export async function GET() {
  try {
    const s = await requireRole(["A", "T", "U"]);          // нэвтрээгүй бол null
    const staff = !!(await requireRole(["A", "T"]));
    const items = await listNotices(s?.userID, staff);
    const courses = staff ? await listCourseOptions() : [];
    return Response.json({ items, canManage: staff, courses });
  } catch (e) { console.error("NOTICE LIST:", e); return fail(e); }
}

// Админ, Багш: { title, content, targetType: "ALL"|"USERS"|"COURSE", courseID? }
export async function POST(req) {
  try {
    const s = await requireRole(["A", "T"]);
    if (!s) return deny();
    await createAnnouncement(s.userID, await req.json());
    return Response.json({ ok: true }, { status: 201 });
  } catch (e) { console.error("NOTICE CREATE:", e); return fail(e); }
}