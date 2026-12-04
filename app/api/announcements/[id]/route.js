import { requireRole, deny } from "@/lib/guard";
import { updateAnnouncement, deleteAnnouncement } from "@/lib/announcements";

const fail = (e) =>
  Response.json({ error: e.status ? e.message : "Серверийн алдаа: " + e.message },
                { status: e.status || 500 });

export async function PUT(req, { params }) {
  try {
    const s = await requireRole(["A", "T"]);
    if (!s) return deny();
    const { id } = await params;
    await updateAnnouncement(Number(id), await req.json());
    return Response.json({ ok: true });
  } catch (e) { console.error("NOTICE UPDATE:", e); return fail(e); }
}

export async function DELETE(_req, { params }) {
  try {
    const s = await requireRole(["A", "T"]);
    if (!s) return deny();
    const { id } = await params;
    await deleteAnnouncement(Number(id));
    return Response.json({ ok: true });
  } catch (e) { console.error("NOTICE DELETE:", e); return fail(e); }
}