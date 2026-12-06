"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import { api } from "@/components/http";

const EMPTY = { id: null, title: "", content: "", targetType: "ALL", courseID: "" };
const TARGET_TEXT = { ALL: "Бүх хэрэглэгч", USERS: "Бүртгэлтэй хэрэглэгчид", COURSE: "Анги" };
const act = { background: "none", border: 0, padding: 0, fontWeight: 700, cursor: "pointer", fontSize: 14 };

// Зарлал: бүх хэрэглэгч үзнэ. Админ, Багш нэмэх / засах / устгана.
export default function NoticesPage() {
  const [list, setList] = useState([]);
  const [courses, setCourses] = useState([]);
  const [canManage, setCanManage] = useState(false);
  const [form, setForm] = useState(null);       // null = форм хаалттай
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const r = await api("/api/announcements");
    if (r.ok) { setList(r.data.items); setCanManage(r.data.canManage); setCourses(r.data.courses || []); }
    else setErr(r.data.error || `Алдаа (${r.status})`);
  }
  useEffect(() => { load(); }, []);

  async function save(e) {
    e.preventDefault();
    setErr(""); setMsg(""); setBusy(true);
    const payload = {
      title: form.title, content: form.content, targetType: form.targetType,
      courseID: form.targetType === "COURSE" ? Number(form.courseID) : null,
    };
    const r = form.id
      ? await api(`/api/announcements/${form.id}`, "PUT", payload)
      : await api("/api/announcements", "POST", payload);
    setBusy(false);
    if (!r.ok) return setErr(r.data.error || `Алдаа (${r.status})`);
    setMsg(form.id ? "Зарлалыг заслаа" : "Зарлал нэмлээ");
    setForm(null);
    load();
  }

  async function del(n) {
    if (!confirm(`"${n.title}" зарлалыг устгах уу?`)) return;
    setErr(""); setMsg("");
    const r = await api(`/api/announcements/${n.notificationID}`, "DELETE");
    if (!r.ok) setErr(r.data.error || `Алдаа (${r.status})`);
    else { setMsg("Зарлалыг устгалаа"); if (form?.id === n.notificationID) setForm(null); }
    load();
  }

  const target = (n) =>
    n.targetType === "COURSE" ? `Анги: ${n.courseName || n.courseID}` : TARGET_TEXT[n.targetType] || n.targetType;

  return (
    <AppShell>
      <PageHead title="Зарлал" />
      {err && <div className="alert alert-danger">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {canManage && !form && (
        <button className="btn btn-primary btn-sm mb-3" onClick={() => setForm({ ...EMPTY })}>
          + Зарлал нэмэх
        </button>
      )}

      {canManage && form && (
        <form onSubmit={save} className="card card-body mb-4">
          <h6 className="mb-3">{form.id ? "Зарлал засах" : "Шинэ зарлал"}</h6>
          <input className="form-control mb-2" placeholder="Гарчиг" maxLength={200}
            value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <textarea className="form-control mb-2" rows={4} placeholder="Агуулга"
            value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
          <div className="d-flex gap-2 mb-2 flex-wrap">
            <select className="form-select form-select-sm" style={{ maxWidth: 240 }}
              value={form.targetType} onChange={(e) => setForm({ ...form, targetType: e.target.value })}>
              <option value="ALL">Бүх хэрэглэгч</option>
              <option value="USERS">Бүртгэлтэй хэрэглэгчид</option>
              <option value="COURSE">Тодорхой анги</option>
            </select>
            {form.targetType === "COURSE" && (
              <select className="form-select form-select-sm" style={{ maxWidth: 280 }}
                value={form.courseID} onChange={(e) => setForm({ ...form, courseID: e.target.value })} required>
                <option value="">Анги сонгох...</option>
                {courses.map((c) => <option key={c.courseID} value={c.courseID}>{c.courseName}</option>)}
              </select>
            )}
          </div>
          <div className="d-flex gap-2">
            <button className="btn btn-primary btn-sm" disabled={busy}>{form.id ? "Хадгалах" : "Нэмэх"}</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setForm(null)}>Болих</button>
          </div>
        </form>
      )}

      {list.map((n) => (
        <div key={n.notificationID} className="card card-body mb-2">
          <div className="d-flex justify-content-between align-items-start gap-3">
            <div>
              <b>{n.title}</b>
              <div className="text-muted small">
                {n.createdDate}{n.LName ? ` · ${n.LName} ${n.FName}` : ""}
                {" · "}<span className="badge text-bg-light">{target(n)}</span>
              </div>
            </div>
            {canManage && (
              <div className="d-flex gap-3 text-nowrap">
                <button style={{ ...act, color: "#2563eb" }}
                  onClick={() => {
                    setForm({ id: n.notificationID, title: n.title, content: n.content,
                              targetType: n.targetType, courseID: n.courseID ?? "" });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}>Засах</button>
                <button style={{ ...act, color: "#dc2626" }} onClick={() => del(n)}>Устгах</button>
              </div>
            )}
          </div>
          <p className="mb-0 mt-2" style={{ whiteSpace: "pre-wrap" }}>{n.content}</p>
        </div>
      ))}
      {list.length === 0 && !err && <div className="text-muted text-center">Зарлал байхгүй байна</div>}
    </AppShell>
  );
}