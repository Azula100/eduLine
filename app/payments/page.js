"use client";
import { useEffect, useMemo, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import Modal from "@/components/Modal";
import { api } from "@/components/http";

const money = (v) => Number(v || 0).toLocaleString("de-DE") + "₮";
const STATE = {
  unpaid:  { text: "Төлөөгүй",   bg: "#fee2e2", color: "#991b1b" },
  partial: { text: "Хэсэгчилсэн", bg: "#fef3c7", color: "#92400e" },
  paid:    { text: "Төлсөн",      bg: "#dcfce7", color: "#166534" },
};
const FILTERS = [["", "Бүгд"], ["unpaid", "Төлөөгүй"], ["partial", "Хэсэгчилсэн"], ["paid", "Төлсөн"]];
const METHOD = { cash: "Бэлнээр", transfer: "Шилжүүлэг", qpay: "Хаан банк QR", card: "Карт" };
const PAY = {
  paid: { text: "Төлөгдсөн", color: "#166534" },
  pending: { text: "Хүлээгдэж буй", color: "#92400e" },
  cancelled: { text: "Цуцлагдсан", color: "#991b1b" },
};
const act = { background: "none", border: 0, padding: 0, fontWeight: 700, cursor: "pointer", fontSize: 14 };

function Card({ title, value, sub }) {
  return (
    <div className="card card-body h-100">
      <div className="text-muted small">{title}</div>
      <div style={{ fontSize: 24, fontWeight: 700 }}>{value}</div>
      {sub && <div className="text-muted small">{sub}</div>}
    </div>
  );
}

// Админ: төлбөрийн тооцоо харах, төлбөр бүртгэх
export default function PaymentsPage() {
  const [data, setData] = useState({ list: [], summary: null });
  const [filter, setFilter] = useState("");
  const [q, setQ] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [sel, setSel] = useState(null);       // сонгосон хүсэлт (modal)

  async function load(query = q) {
    const r = await api("/api/admin/payments?q=" + encodeURIComponent(query));
    if (r.ok) { setData(r.data); setErr(""); }
    else setErr(r.status === 403 ? "Энэ хуудсыг зөвхөн Админ харна" : r.data.error || `Алдаа (${r.status})`);
  }
  useEffect(() => { load(""); }, []);   // eslint-disable-line

  const rows = useMemo(
    () => data.list.filter((r) => !filter || r.state === filter), [data.list, filter]);
  const s = data.summary;

  // Modal нээлттэй байхад тооцоо шинэчлэгдвэл сонгосон мөрийг нь шинэчилнэ
  const current = sel && data.list.find((r) => r.orderID === sel.orderID);

  return (
    <AppShell>
      <PageHead title="Төлбөрийн тооцоо" />
      {err && <div className="alert alert-danger">{err}</div>}
      {msg && <div className="alert alert-success">{msg}</div>}

      {s && (
        <div className="row g-3 mb-4">
          <div className="col-6 col-md-3"><Card title="Нийт авах төлбөр" value={money(s.expected)} /></div>
          <div className="col-6 col-md-3"><Card title="Төлөгдсөн" value={money(s.paid)} /></div>
          <div className="col-6 col-md-3"><Card title="Үлдэгдэл" value={money(s.balance)} /></div>
          <div className="col-6 col-md-3">
            <Card title="Суралцагч" value={data.list.length}
              sub={`Төлсөн ${s.fullyPaid} · Хэсэгчилсэн ${s.partial} · Төлөөгүй ${s.unpaid}`} />
          </div>
        </div>
      )}

      <div className="d-flex gap-2 mb-3 flex-wrap align-items-center">
        {FILTERS.map(([k, label]) => (
          <button key={k} onClick={() => setFilter(k)}
            className={"btn btn-sm " + (filter === k ? "btn-primary" : "btn-outline-primary")}>{label}</button>
        ))}
        <input className="form-control form-control-sm ms-auto" style={{ maxWidth: 240 }}
          placeholder="Нэр, утас, анги хайх" value={q}
          onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load(q)} />
      </div>

      <div className="table-responsive">
        <table className="table align-middle" style={{ background: "#fff" }}>
          <thead>
            <tr style={{ textTransform: "uppercase", fontSize: 13 }}>
              <th>Суралцагч</th><th>Анги</th><th className="text-end">Төлбөр</th>
              <th className="text-end">Төлсөн</th><th className="text-end">Үлдэгдэл</th>
              <th>Төлөв</th><th>Үйлдэх</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const st = STATE[r.state];
              return (
                <tr key={r.orderID} style={{ background: i % 2 === 0 ? "#f1f1f1" : "#fff" }}>
                  <td>{r.LName} {r.FName}<div className="text-muted small">{r.utas}</div></td>
                  <td>{r.courseName}</td>
                  <td className="text-end text-nowrap">{money(r.price)}</td>
                  <td className="text-end text-nowrap">{money(r.paid)}</td>
                  <td className="text-end text-nowrap"><b>{money(r.balance)}</b>
                    {r.pendingAmount > 0 && <div className="small" style={{ color: "#92400e" }}>Баталгаажаагүй: {money(r.pendingAmount)}</div>}
                  </td>
                  <td>
                    <span style={{ background: st.bg, color: st.color, borderRadius: 999,
                      padding: "3px 10px", fontSize: 13, fontWeight: 600 }}>{st.text}</span>
                    {r.lastPaid && <div className="text-muted small">{r.lastPaid}</div>}
                  </td>
                  <td><button style={{ ...act, color: "#0d4bb5" }} onClick={() => setSel(r)}>Төлбөр бүртгэх</button></td>
                </tr>
              );
            })}
            {rows.length === 0 && !err && (
              <tr><td colSpan="7" className="text-center text-muted">Баталсан хүсэлт байхгүй байна</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {current && (
        <PayModal row={current} onClose={() => setSel(null)}
          onChanged={(m) => { setMsg(m); load(); }} />
      )}
    </AppShell>
  );
}

function PayModal({ row, onClose, onChanged }) {
  const [hist, setHist] = useState([]);
  const [amount, setAmount] = useState(String(row.balance || ""));
  const [method, setMethod] = useState("cash");
  const [note, setNote] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadHist() {
    const r = await api(`/api/admin/payments?orderID=${row.orderID}`);
    if (r.ok) setHist(r.data);
  }
  useEffect(() => { loadHist(); }, [row.paid, row.pendingAmount]);   // eslint-disable-line

  async function save(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    const r = await api("/api/admin/payments", "POST",
      { orderID: row.orderID, amount: Number(amount), method, note });
    setBusy(false);
    if (!r.ok) return setErr(r.data.error || `Алдаа (${r.status})`);
    setNote(""); onChanged("Төлбөрийг бүртгэлээ");
  }
  async function confirmQr(p) {
    if (!confirm(`${money(p.amount)} Хаан банкны дансанд орж ирсэн эсэхийг шалгасан уу? Баталгаажуулах уу?`)) return;
    const r = await api(`/api/admin/payments/${p.payID}`, "PATCH");
    if (!r.ok) return setErr(r.data.error || `Алдаа (${r.status})`);
    onChanged("QR төлбөрийг баталгаажууллаа");
  }
  async function cancel(p) {
    if (!confirm("Энэ төлбөрийг цуцлах уу?")) return;
    const r = await api(`/api/admin/payments/${p.payID}`, "DELETE");
    if (!r.ok) return setErr(r.data.error || `Алдаа (${r.status})`);
    onChanged("Төлбөрийг цуцаллаа");
  }

  return (
    <Modal title={`${row.LName} ${row.FName} · ${row.courseName}`} onClose={onClose}>
      {err && <div className="alert alert-danger py-2">{err}</div>}
      <div className="d-flex justify-content-between small mb-3">
        <span>Төлбөр: <b>{money(row.price)}</b></span>
        <span>Төлсөн: <b>{money(row.paid)}</b></span>
        <span>Үлдэгдэл: <b>{money(row.balance)}</b></span>
      </div>

      {row.balance > 0 && (
        <form onSubmit={save} className="mb-4">
          <div className="row g-2">
            <div className="col-6">
              <label className="form-label small mb-0">Дүн (₮)</label>
              <input className="form-control form-control-sm" inputMode="numeric" value={amount} required
                onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />
            </div>
            <div className="col-6">
              <label className="form-label small mb-0">Төрөл</label>
              <select className="form-select form-select-sm" value={method} onChange={(e) => setMethod(e.target.value)}>
                <option value="cash">Бэлнээр</option>
                <option value="transfer">Шилжүүлэг</option>
              </select>
            </div>
            <div className="col-12">
              <input className="form-control form-control-sm" placeholder="Тэмдэглэл (заавал биш)"
                maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </div>
          <button className="btn btn-primary btn-sm mt-2" disabled={busy}>Бүртгэх</button>
        </form>
      )}

      <h6>Төлбөрийн түүх</h6>
      <table className="table table-sm align-middle mb-0">
        <thead><tr><th>Огноо</th><th>Төрөл</th><th className="text-end">Дүн</th><th>Төлөв</th><th /></tr></thead>
        <tbody>
          {hist.map((p) => {
            const ps = PAY[p.payStatus] || { text: p.payStatus, color: "#333" };
            return (
              <tr key={p.payID} style={p.payStatus === "cancelled" ? { opacity: .55 } : undefined}>
                <td className="text-nowrap small">{p.paidDate}
                  {p.method === "qpay" && <div className="text-muted">Лавлах: EDU{p.payID}</div>}
                  {p.note && <div className="text-muted">{p.note}</div>}</td>
                <td>{METHOD[p.method] || p.method}</td>
                <td className="text-end text-nowrap">{money(p.amount)}</td>
                <td style={{ color: ps.color, fontWeight: 600 }} className="small">{ps.text}</td>
                <td className="text-nowrap">
                  {p.payStatus === "pending" && (
                    <button style={{ ...act, color: "#16a34a", fontSize: 13 }} onClick={() => confirmQr(p)}>Баталгаажуулах</button>
                  )}{" "}
                  {p.payStatus !== "cancelled" && (
                    <button style={{ ...act, color: "#dc2626", fontSize: 13 }} onClick={() => cancel(p)}>Цуцлах</button>
                  )}
                </td>
              </tr>
            );
          })}
          {hist.length === 0 && <tr><td colSpan="5" className="text-center text-muted">Төлбөр бүртгэгдээгүй</td></tr>}
        </tbody>
      </table>
    </Modal>
  );
}