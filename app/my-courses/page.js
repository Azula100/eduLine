"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import Modal from "@/components/Modal";
import { api } from "@/components/http";
import { BANK } from "@/components/bank";

const money = (v) => Number(v || 0).toLocaleString("de-DE") + "₮";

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
  const [bal, setBal] = useState({});          // orderID -> { price, paid, balance }
  const [qr, setQr] = useState(null);          // { payID, amount, image, courseName }

  async function load() {
    const r = await api("/api/my/courses");
    if (r.ok) setList(r.data);
    else setErr(r.data.error || `Алдаа (${r.status})`);
    const b = await api("/api/payments/qr");   // зөвхөн суралцагчид (U)
    if (b.ok) setBal(Object.fromEntries(b.data.map((x) => [x.orderID, x])));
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

  function pay(o) {
    setErr(""); setMsg("");
    setQr({ orderID: o.orderID, courseName: o.courseName, balance: bal[o.orderID]?.balance || 0 });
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
          <thead><tr><th>Анги</th><th>Баталсан огноо</th><th>Төлөв</th><th className="text-end">Төлбөр</th><th className="text-end">Үлдэгдэл</th><th></th></tr></thead>
          <tbody>
            {enrolled.map((o) => (
              <tr key={o.orderID}>
                <td>{o.courseName}</td>
                <td className="text-nowrap">{o.actionDate || "-"}</td>
                <td><Badge s={o.orderStatus} /></td>
                <td className="text-end text-nowrap">{bal[o.orderID] ? money(bal[o.orderID].price) : "-"}</td>
                <td className="text-end text-nowrap">
                  {bal[o.orderID] ? (bal[o.orderID].balance > 0 ? <b>{money(bal[o.orderID].balance)}</b> : "Төлсөн") : "-"}
                </td>
                <td>
                  {bal[o.orderID]?.balance > 0 && (
                    <button className="btn btn-primary btn-sm" disabled={busy === o.orderID}
                      onClick={() => pay(o)}>QR төлбөр төлөх</button>
                  )}
                </td>
              </tr>
            ))}
            {enrolled.length === 0 && (
              <tr><td colSpan="6" className="text-center text-muted">Бүртгэлтэй сургалт байхгүй</td></tr>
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

      {qr && (
        <QrModal qr={qr} onClose={() => setQr(null)}
          onPaid={() => { setMsg("Төлбөр амжилттай төлөгдлөө"); load(); }} />
      )}
    </AppShell>
  );
}

// Хаан банкны QR харуулна. Суралцагч төлөөд "Төлсөн" дарахад админд шалгахаар очно.
function QrModal({ qr, onClose, onPaid }) {
  const [amount, setAmount] = useState(String(qr.balance));
  const [sent, setSent] = useState(null);          // { payID, amount, reference }
  const [status, setStatus] = useState("pending");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  async function send() {
    setErr(""); setBusy(true);
    const r = await api("/api/payments/qr", "POST", { orderID: qr.orderID, amount: Number(amount) });
    setBusy(false);
    if (!r.ok) return setErr(r.data.error || `Алдаа (${r.status})`);
    setSent(r.data);
  }

  // Админ баталгаажуулах хүртэл 4 секунд тутам төлвийг шалгана
  useEffect(() => {
    if (!sent || status !== "pending") return;
    const t = setInterval(async () => {
      const r = await api(`/api/payments/qr?payID=${sent.payID}`);
      if (r.ok && r.data.status !== "pending") {
        setStatus(r.data.status);
        if (r.data.status === "paid") onPaid();
      }
    }, 4000);
    return () => clearInterval(t);
  }, [sent, status]);   // eslint-disable-line

  return (
    <Modal title={`${BANK.name} · QR төлбөр`} onClose={onClose}>
      <div className="text-center">
        <div className="mb-1">{qr.courseName}</div>
        {err && <div className="alert alert-danger py-2">{err}</div>}

        {status === "paid" ? (
          <div className="alert alert-success">Төлбөр баталгаажлаа. Баярлалаа!</div>
        ) : status === "cancelled" ? (
          <div className="alert alert-warning">Энэ мэдэгдэл цуцлагдсан байна. Шинээр илгээнэ үү.</div>
        ) : (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={BANK.qrImage} alt="Хаан банк QR" width={260}
              style={{ maxWidth: "100%", height: "auto" }} />
            <div className="small mt-2">
              <div>{BANK.name}: <b>{BANK.account}</b></div>
              <div>Эзэмшигч: <b>{BANK.owner}</b></div>
            </div>

            {!sent ? (
              <>
                <div className="mt-3 text-start">
                  <label className="form-label small mb-0">Төлөх дүн (₮)</label>
                  <input className="form-control" inputMode="numeric" value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/\D/g, ""))} />
                  <div className="text-muted small">Үлдэгдэл: {money(qr.balance)}</div>
                </div>
                <button className="btn btn-primary w-100 mt-3" disabled={busy || !Number(amount)} onClick={send}>
                  Төлсөн
                </button>
                <div className="text-muted small mt-2">
                  Банкны аппаараа QR-ийг уншуулж төлсний дараа "Төлсөн" товчийг дарна уу.
                </div>
              </>
            ) : (
              <div className="alert alert-info mt-3 mb-0 text-start">
                <b>{money(sent.amount)}</b> төлсөн гэж илгээлээ. Админ банкны хуулгыг шалгаад баталгаажуулна.
                <div className="small mt-1">
                  Гүйлгээний утгад <b>{sent.reference}</b> гэж бичсэн бол илүү хурдан шалгагдана.
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Modal>
  );
}