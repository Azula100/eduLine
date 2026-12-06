"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import { api } from "@/components/http";

const ROLE_TEXT = { U: "Суралцагч", T: "Багш", A: "Админ" };
const TABS = [
  { key: "students", label: "Суралцагчид" },
  { key: "staff", label: "Админ, багш" },
];

// Суралцагч удирдах + Админ, багш удирдах
// Багш/админ нэмэх = бүртгэлтэй суралцагчийн эрхийг "Багш"/"Админ" болгох
export default function UsersPage() {
  const [kind, setKind] = useState("students");
  const [q, setQ] = useState("");
  const [list, setList] = useState([]);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  async function load(k = kind, query = q) {
    setErr("");
    const r = await api(`/api/admin/users?kind=${k}&q=${encodeURIComponent(query)}`);
    if (r.ok) setList(r.data);
    else { setList([]); setErr(r.status === 403 ? "Энэ жагсаалтыг зөвхөн Админ харна" : r.data.error || `Алдаа (${r.status})`); }
  }
  useEffect(() => { load(kind, q); }, [kind]); // eslint-disable-line

  async function changeRole(u, role) {
    if (role === u.role) return;
    if (!confirm(`${u.LName} ${u.FName}-ийн эрхийг "${ROLE_TEXT[role]}" болгох уу?`)) return;
    setErr(""); setMsg("");
    const r = await api(`/api/admin/users/${u.userID}`, "PATCH", { role });
    if (!r.ok) setErr(r.data.error || `Алдаа (${r.status})`);
    else setMsg("Эрхийг өөрчиллөө");
    load();
  }

  async function del(u) {
    if (!confirm(`${u.LName} ${u.FName}-ийг устгах уу?`)) return;
    setErr(""); setMsg("");
    const r = await api(`/api/admin/users/${u.userID}`, "DELETE");
    if (!r.ok) setErr(r.data.error || `Алдаа (${r.status})`);
    else setMsg("Хэрэглэгчийг устгалаа");
    load();
  }

  return (
    <AppShell>
      <PageHead title="Хэрэглэгч удирдах" />
      {err && <div className="alert alert-danger">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="d-flex gap-2 mb-3 flex-wrap align-items-center">
        {TABS.map((t) => (
          <button key={t.key} onClick={() => setKind(t.key)}
            className={"btn btn-sm " + (kind === t.key ? "btn-primary" : "btn-outline-primary")}>
            {t.label}
          </button>
        ))}
        <input className="form-control form-control-sm ms-auto" style={{ maxWidth: 240 }}
          placeholder="Нэр, утасаар хайх" value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && load()} />
        <button className="btn btn-sm btn-outline-secondary" onClick={() => load()}>Хайх</button>
      </div>

      <div className="table-responsive">
        <table className="table align-middle" style={{ background: "#fff" }}>
          <thead>
            <tr style={{ textTransform: "uppercase", fontSize: 13 }}>
              <th style={{ width: 50 }}>#</th><th>Нэр</th><th>Утас</th><th>Эрх</th><th>Үйлдэх</th>
            </tr>
          </thead>
          <tbody>
            {list.map((u, i) => (
              <tr key={u.userID}>
                <td title={`ID: ${u.userID}`}><b>{i + 1}</b></td>
                <td>{u.LName} {u.FName}</td>
                <td>{u.utas}</td>
                <td>
                  <select className="form-select form-select-sm" style={{ maxWidth: 140 }}
                    value={u.role} onChange={(e) => changeRole(u, e.target.value)}>
                    {Object.entries(ROLE_TEXT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </td>
                <td>
                  <button className="btn btn-link btn-sm text-danger p-0 fw-bold"
                    onClick={() => del(u)}>Устгах</button>
                </td>
              </tr>
            ))}
            {list.length === 0 && !err && (
              <tr><td colSpan="5" className="text-center text-muted">Хэрэглэгч олдсонгүй</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
