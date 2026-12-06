"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import { api } from "@/components/http";

const EMPTY = { id: null, LName: "", FName: "", RD: "", userMail: "", utas: "", sumID: "", password: "" };
const act = { background: "none", border: 0, padding: 0, fontWeight: 700, cursor: "pointer", fontSize: 14 };

export default function TeachersPage() {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(null);      
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const r = await api("/api/admin/teachers");
    if (r.ok) setList(r.data);
    else setErr(r.status === 403 ? "Энэ хуудсыг зөвхөн Админ харна" : r.data.error || `Алдаа (${r.status})`);
  }
  useEffect(() => { load(); }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setErr(""); setMsg(""); setBusy(true);
    const { id, ...payload } = form;
    const r = id
      ? await api(`/api/admin/teachers/${id}`, "PUT", payload)
      : await api("/api/admin/teachers", "POST", payload);
    setBusy(false);
    if (!r.ok) return setErr(r.data.error || `Алдаа (${r.status})`);
    setMsg(id ? "Багшийн мэдээллийг заслаа" : "Багшийг бүртгэлээ");
    setForm(null);
    load();
  }

  async function toggle(t) {
    setErr(""); setMsg("");
    const r = await api(`/api/admin/teachers/${t.userID}`, "PATCH", { isActive: !t.isActive });
    if (!r.ok) setErr(r.data.error || `Алдаа (${r.status})`);
    load();
  }

  async function del(t) {
    if (!confirm(`${t.LName} ${t.FName} багшийг устгах уу?`)) return;
    setErr(""); setMsg("");
    const r = await api(`/api/admin/teachers/${t.userID}`, "DELETE");
    if (!r.ok) setErr(r.data.error || `Алдаа (${r.status})`);
    else setMsg("Багшийг устгалаа");
    load();
  }

  return (
    <AppShell>
      <PageHead title="Багш нар" />
      {err && <div className="alert alert-danger">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="text-end mb-3">
        {!form && (
          <button style={{ ...act, color: "#16a34a" }} onClick={() => setForm({ ...EMPTY })}>НЭМЭХ</button>
        )}
      </div>

      {form && (
        <form onSubmit={save} className="card card-body mb-4">
          <h6 className="mb-3">{form.id ? "Багш засах" : "Шинэ багш бүртгэх"}</h6>
          <div className="row g-2 mb-2">
            <div className="col-md-4">
              <input className="form-control" placeholder="Овог" value={form.LName} onChange={set("LName")} required />
            </div>
            <div className="col-md-4">
              <input className="form-control" placeholder="Нэр" value={form.FName} onChange={set("FName")} required />
            </div>
            <div className="col-md-4">
              <input className="form-control" placeholder="Регистр (АБ12345678)" maxLength={10}
                value={form.RD} onChange={(e) => setForm({ ...form, RD: e.target.value.toUpperCase() })} required />
            </div>
          </div>
          <div className="row g-2 mb-3">
            <div className="col-md-4">
              <input type="email" className="form-control" placeholder="И-мэйл" value={form.userMail}
                onChange={set("userMail")} required />
            </div>
            <div className="col-md-4">
              <input className="form-control" placeholder="Утас (8 оронтой)" inputMode="numeric" maxLength={8}
                value={form.utas} onChange={(e) => setForm({ ...form, utas: e.target.value.replace(/\D/g, "") })} required />
            </div>
            <div className="col-md-4">
              <input className="form-control" placeholder="Сум/дүүргийн ID (заавал биш)" inputMode="numeric"
                value={form.sumID} onChange={(e) => setForm({ ...form, sumID: e.target.value.replace(/\D/g, "") })} />
            </div>
          </div>
          <input type="password" className="form-control mb-3" autoComplete="new-password"
            placeholder={form.id ? "Шинэ нууц үг (хоосон бол өөрчлөгдөхгүй)" : "Нууц үг (6+ тэмдэгт)"}
            value={form.password} onChange={set("password")} required={!form.id} />
          <div className="d-flex gap-2">
            <button className="btn btn-primary btn-sm" disabled={busy}>{form.id ? "Хадгалах" : "Бүртгэх"}</button>
            <button type="button" className="btn btn-outline-secondary btn-sm" onClick={() => setForm(null)}>Болих</button>
          </div>
        </form>
      )}

      <div className="row g-4">
        {list.map((t) => (
          <div key={t.userID} className="col-md-6 col-lg-4">
            <div className="card card-body h-100" style={{ opacity: t.isActive ? 1 : 0.65 }}>
              <div className="d-flex align-items-center gap-3 mb-2">
                <div style={{ width: 64, height: 64, borderRadius: "50%", background: "#dbeafe", color: "#1d4ed8",
                  display: "flex", alignItems: "center", justifyContent: "center", fontSize: 26, fontWeight: 700 }}>
                  {(t.FName || "?").charAt(0).toUpperCase()}
                </div>
                <div>
                  <div>{t.LName} <b>{t.FName}</b></div>
                  <div className="text-muted small">{t.utas} · {t.userMail}</div>
                </div>
              </div>
              <div className="d-flex gap-3 flex-wrap">
                <button style={{ ...act, color: t.isActive ? "#16a34a" : "#6b7280" }} onClick={() => toggle(t)}
                  title="Дарж идэвхтэй/идэвхгүй болгоно">
                  {t.isActive ? "ИДЭВХТЭЙ" : "ИДЭВХГҮЙ"}
                </button>
                <button style={{ ...act, color: "#16a34a" }}
                  onClick={() => { setForm({ id: t.userID, LName: t.LName, FName: t.FName, RD: t.RD || "",
                    userMail: t.userMail || "", utas: t.utas || "", sumID: t.sumID ?? "", password: "" });
                    window.scrollTo({ top: 0, behavior: "smooth" }); }}>ЗАСАХ</button>
                <button style={{ ...act, color: "#dc2626" }} onClick={() => del(t)}>УСТГАХ</button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {list.length === 0 && !err && <div className="text-muted text-center">Багш бүртгэгдээгүй байна</div>}
    </AppShell>
  );
}