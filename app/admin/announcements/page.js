"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import { api } from "@/components/http";

const EMPTY = { id: null, title: "", body: "" };
const act = { background: "none", border: 0, padding: 0, fontWeight: 700, cursor: "pointer", fontSize: 14 };

// Админ, Багш: зарлал нэмэх, засах, устгах
export default function AnnouncementsAdminPage() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const r = await api("/api/announcements");
    if (r.ok) setList(r.data);
    else setErr(r.data.error || `Алдаа (${r.status})`);
  }
  useEffect(() => { load(); }, []);

  async function save(e) {
    e.preventDefault();
    setErr(""); setMsg(""); setBusy(true);
    const payload = { title: form.title, body: form.body };
    const r = form.id
      ? await api(`/api/announcements/${form.id}`, "PUT", payload)
      : await api("/api/announcements", "POST", payload);
    setBusy(false);
    if (!r.ok) return setErr(r.data.error || `Алдаа (${r.status})`);
    setMsg(form.id ? "Зарлалыг заслаа" : "Зарлал нэмлээ");
    setForm(EMPTY);
    load();
  }

  async function del(a) {
    if (!confirm(`"${a.title}" зарлалыг устгах уу?`)) return;
    setErr(""); setMsg("");
    const r = await api(`/api/announcements/${a.annID}`, "DELETE");
    if (!r.ok) setErr(r.data.error || `Алдаа (${r.status})`);
    else { setMsg("Зарлалыг устгалаа"); if (form.id === a.annID) setForm(EMPTY); }
    load();
  }

  return (
    <AppShell>
      <PageHead title="Зарлал удирдах" />
      {err && <div className="alert alert-danger">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <form onSubmit={save} className="card card-body mb-4">
        <h6 className="mb-3">{form.id ? "Зарлал засах" : "Шинэ зарлал"}</h6>
        <input className="form-control mb-2" placeholder="Гарчиг" maxLength={150}
          value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
        <textarea className="form-control mb-2" rows={4} placeholder="Агуулга"
          value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required />
        <div className="d-flex gap-2">
          <button className="btn btn-primary btn-sm" disabled={busy}>
            {form.id ? "Хадгалах" : "Нэмэх"}
          </button>
          {form.id && (
            <button type="button" className="btn btn-outline-secondary btn-sm"
              onClick={() => setForm(EMPTY)}>Болих</button>
          )}
        </div>
      </form>

      {list.map((a) => (
        <div key={a.annID} className="card card-body mb-2">
          <div className="d-flex justify-content-between align-items-start gap-3">
            <div>
              <b>{a.title}</b>
              <div className="text-muted small">
                {a.createdAt}{a.LName ? ` · ${a.LName} ${a.FName}` : ""}
                {a.updatedAt ? ` · засварласан ${a.updatedAt}` : ""}
              </div>
            </div>
            <div className="d-flex gap-3 text-nowrap">
              <button style={{ ...act, color: "#2563eb" }}
                onClick={() => { setForm({ id: a.annID, title: a.title, body: a.body }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                Засах
              </button>
              <button style={{ ...act, color: "#dc2626" }} onClick={() => del(a)}>Устгах</button>
            </div>
          </div>
          <p className="mb-0 mt-2" style={{ whiteSpace: "pre-wrap" }}>{a.body}</p>
        </div>
      ))}
      {list.length === 0 && !err && <div className="text-muted text-center">Зарлал байхгүй байна</div>}
    </AppShell>
  );
}
