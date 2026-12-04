"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import { api } from "@/components/http";

const STATUS = {
  pending:  { text: "Хүлээгдэж буй", bg: "#fef3c7", color: "#92400e" },
  approved: { text: "Баталсан",      bg: "#dcfce7", color: "#166534" },
  rejected: { text: "Татгалзсан",    bg: "#fee2e2", color: "#991b1b" },
};

function Badge({ s }) {
  const st = STATUS[s] || { text: s, bg: "#eee", color: "#333" };
  return (
    <span style={{ background: st.bg, color: st.color, borderRadius: 999,
      padding: "3px 10px", fontSize: 13, fontWeight: 600 }}>{st.text}</span>
  );
}

// Суралцагч: бүртгүүлсэн сургалтууд + илгээсэн хүсэлтээ цуцлах
export default function MyCoursesPage() {
  const [list, setList] = useState([]);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(null);

  async function load() {
    const r = await api("/api/my/courses");
    if (r.ok) setList(r.data);
    else setErr(r.data.error || `Алдаа (${r.status})`);
  }
  useEffect(() => { load(); }, []);

  async function cancel(o) {
    if (!confirm(`"${o.courseName}" ангийн хүсэлтийг цуцлах уу?`)) return;
    setErr(""); setMsg(""); setBusy(o.orderID);
    const r = await api(`/api/orders/${o.orderID}`, "DELETE");
    setBusy(null);
    if (!r.ok) setErr(r.data.error || `Алдаа (${r.status})`);
    else setMsg("Хүсэлтийг цуцаллаа");
    load();
  }

  const enrolled = list.filter((o) => o.orderStatus === "approved");
  const others = list.filter((o) => o.orderStatus !== "approved");

  return (
    <AppShell>
      <PageHead title="Миний сургалтууд" />
      {err && <div className="alert alert-danger">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <h6 className="mb-2">Бүртгэлтэй сургалтууд</h6>
      <div className="table-responsive mb-4">
        <table className="table align-middle" style={{ background: "#fff" }}>
          <thead><tr><th>Анги</th><th>Баталсан огноо</th><th>Төлөв</th></tr></thead>
          <tbody>
            {enrolled.map((o) => (
              <tr key={o.orderID}>
                <td>{o.courseName}</td>
                <td className="text-nowrap">{o.actionDate || "-"}</td>
                <td><Badge s={o.orderStatus} /></td>
              </tr>
            ))}
            {enrolled.length === 0 && (
              <tr><td colSpan="3" className="text-center text-muted">Бүртгэлтэй сургалт байхгүй</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <h6 className="mb-2">Илгээсэн хүсэлтүүд</h6>
      <div className="table-responsive">
        <table className="table align-middle" style={{ background: "#fff" }}>
          <thead><tr><th>Анги</th><th>Илгээсэн</th><th>Төлөв</th><th>Үйлдэх</th></tr></thead>
          <tbody>
            {others.map((o) => (
              <tr key={o.orderID}>
                <td>{o.courseName}</td>
                <td className="text-nowrap">{o.orderDate}</td>
                <td><Badge s={o.orderStatus} /></td>
                <td>
                  {o.orderStatus === "pending" && (
                    <button className="btn btn-link btn-sm text-danger p-0 fw-bold"
                      disabled={busy === o.orderID} onClick={() => cancel(o)}>Цуцлах</button>
                  )}
                </td>
              </tr>
            ))}
            {others.length === 0 && (
              <tr><td colSpan="4" className="text-center text-muted">Хүсэлт байхгүй байна</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
