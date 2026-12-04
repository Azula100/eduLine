"use client";
import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import { api } from "@/components/http";

const FILTERS = [
  { key: "", label: "Бүгд" },
  { key: "pending", label: "Хүлээгдэж буй" },
  { key: "approved", label: "Баталсан" },
  { key: "rejected", label: "Татгалзсан" },
];
const STATUS = {
  pending:  { text: "Хүлээгдэж буй", bg: "#fef3c7", color: "#92400e" },
  approved: { text: "Баталсан",      bg: "#dcfce7", color: "#166534" },
  rejected: { text: "Татгалзсан",    bg: "#fee2e2", color: "#991b1b" },
};
const act = { background: "none", border: 0, padding: 0, fontWeight: 700, cursor: "pointer", fontSize: 14 };

// Анги дүүргэлтийн өнгө (баримтын ERD №6):
// 50%-иас доош = хар, 70% хүртэл = ногоон, 90%+ = улаан.
// 70-90% хооронд баримтад өнгө заагаагүй тул түр улбар шар тавьсан - багтайгаа тохирч солино.
function fillColor(approved, cap) {
  if (!cap) return "#111";
  const p = (approved / cap) * 100;
  if (p < 50) return "#111";
  if (p <= 70) return "#16a34a";
  if (p < 90) return "#ea580c";
  return "#dc2626";
}

// Серверийн алдааг ойлгомжтой болгох (жишээ нь: foreign key)
function friendlyError(r) {
  const text = (r.data && r.data.error) || "";
  if (r.status === 409 || /foreign key|parent row|fk_pay_order/i.test(text)) {
    return "Энэ хүсэлттэй төлбөр холбогдсон тул устгах боломжгүй. Төлбөрийг эхлээд цуцлах шаардлагатай.";
  }
  return text || `Алдаа (${r.status})`;
}

export default function RequestsPage() {
  const [list, setList] = useState([]);
  const [filter, setFilter] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(null);       // ажиллаж буй хүсэлтийн ID

  async function load(f = filter) {
    const r = await api("/api/admin/orders" + (f ? `?status=${f}` : ""));
    if (r.ok) setList(r.data);
    else setErr(r.status === 403 ? "Энэ хуудсыг зөвхөн Багш, Админ харна" : r.data.error || `Алдаа (${r.status})`);
  }
  useEffect(() => { load(filter); }, [filter]);   // eslint-disable-line

  // Хамгийн сүүлийн хүсэлт дээрээ. Огноо тэнцүү бол orderID-аар.
  // (orderDate нь "2026-11-20 12:06" хэлбэртэй тул тэмдэгтээр харьцуулахад зөв ажиллана)
  const sorted = useMemo(
    () =>
      [...list].sort((a, b) => {
        const d = String(b.orderDate).localeCompare(String(a.orderDate));
        return d !== 0 ? d : Number(b.orderID) - Number(a.orderID);
      }),
    [list]
  );

  async function setStatus(o, status) {
    setErr(""); setMsg(""); setBusy(o.orderID);
    const r = await api(`/api/orders/${o.orderID}`, "PATCH", { status });
    setBusy(null);
    if (!r.ok) setErr(friendlyError(r));
    else setMsg(status === "approved" ? "Хүсэлтийг баталлаа" : "Хүсэлтээс татгалзлаа");
    load();
  }
  async function del(o) {
    if (!confirm("Татгалзсан хүсэлтийг устгах уу?")) return;
    setErr(""); setMsg(""); setBusy(o.orderID);
    const r = await api(`/api/orders/${o.orderID}`, "DELETE");
    setBusy(null);
    if (!r.ok) setErr(friendlyError(r));
    else setMsg("Хүсэлтийг устгалаа");
    load();
  }

  return (
    <AppShell>
      <PageHead title="Хүсэлтүүд" />
      {err && <div className="alert alert-danger">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      <div className="d-flex gap-2 mb-3 flex-wrap">
        {FILTERS.map((f) => (
          <button key={f.key} onClick={() => setFilter(f.key)}
            className={"btn btn-sm " + (filter === f.key ? "btn-primary" : "btn-outline-primary")}>
            {f.label}
          </button>
        ))}
      </div>

      <div className="table-responsive">
        <table className="table align-middle" style={{ background: "#fff" }}>
          <thead>
            <tr style={{ textTransform: "uppercase", fontSize: 13 }}>
              <th style={{ width: 50 }}>#</th><th>Суралцагч</th><th>Анги</th>
              <th>Дүүргэлт</th><th>Илгээсэн</th><th>Төлөв</th><th>Үйлдэх</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((o, i) => {
              const st = STATUS[o.orderStatus] || { text: o.orderStatus, bg: "#eee", color: "#333" };
              const disabled = busy === o.orderID;
              return (
                <tr key={o.orderID} style={{ background: i % 2 === 0 ? "#f1f1f1" : "#fff" }}>
                  {/* Дарааллын дугаар (1, 2, 3...). Жинхэнэ orderID зөвхөн hover хийхэд харагдана */}
                  <td title={`Захиалгын ID: ${o.orderID}`}><b>{i + 1}</b></td>
                  <td>
                    {o.LName} {o.FName}
                    <div className="text-muted small">{o.utas}</div>
                  </td>
                  <td>{o.courseName}</td>
                  <td>
                    <b style={{ color: fillColor(Number(o.approvedCount), Number(o.suudalToo)) }}>
                      {o.approvedCount}/{o.suudalToo}
                    </b>
                  </td>
                  <td className="text-nowrap">{o.orderDate}</td>
                  <td>
                    <span style={{ background: st.bg, color: st.color, borderRadius: 999,
                      padding: "3px 10px", fontSize: 13, fontWeight: 600 }}>{st.text}</span>
                    {o.actionDate && <div className="text-muted small">{o.actionDate}</div>}
                  </td>
                  <td>
                    {o.orderStatus !== "approved" && (
                      <button style={{ ...act, color: "#16a34a", display: "block" }} disabled={disabled}
                        onClick={() => setStatus(o, "approved")}>Батлах</button>
                    )}
                    {o.orderStatus !== "rejected" && (
                      <button style={{ ...act, color: "#dc2626", display: "block" }} disabled={disabled}
                        onClick={() => setStatus(o, "rejected")}>Татгалзах</button>
                    )}
                    {o.orderStatus === "rejected" && (
                      <button style={{ ...act, color: "#888", display: "block", fontWeight: 400 }} disabled={disabled}
                        onClick={() => del(o)}>Устгах</button>
                    )}
                  </td>
                </tr>
              );
            })}
            {sorted.length === 0 && !err && (
              <tr><td colSpan="7" className="text-center text-muted">Хүсэлт байхгүй байна</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}