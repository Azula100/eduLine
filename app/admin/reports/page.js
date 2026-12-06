"use client";
import { useEffect, useState } from "react";
import AppShell from "@/components/AppShell";
import PageHead from "@/components/PageHead";
import { api } from "@/components/http";
import { HBars, Columns, fillColor } from "@/components/Bars";

const ymd = (d) => d.toLocaleDateString("sv-SE"); // YYYY-MM-DD
const daysAgo = (n) => ymd(new Date(Date.now() - n * 864e5));

const STATUS_ROWS = [
  ["pending",  "Хүлээгдэж буй", "#f59e0b"],
  ["approved", "Баталсан",      "#16a34a"],
  ["rejected", "Татгалзсан",    "#dc2626"],
];

function Card({ title, value, sub }) {
  return (
    <div className="card card-body h-100">
      <div className="text-muted small">{title}</div>
      <div style={{ fontSize: 26, fontWeight: 700 }}>{value}</div>
      {sub && <div className="text-muted small">{sub}</div>}
    </div>
  );
}

// Админ, Багш: тайлан, автомат тооцоолол
export default function ReportsPage() {
  const [from, setFrom] = useState(daysAgo(29));
  const [to, setTo] = useState(ymd(new Date()));
  const [data, setData] = useState(null);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  async function load() {
    setErr(""); setLoading(true);
    const r = await api(`/api/admin/reports?from=${from}&to=${to}`);
    setLoading(false);
    if (r.ok) setData(r.data);
    else setErr(r.status === 403 ? "Энэ хуудсыг зөвхөн Багш, Админ харна" : r.data.error || `Алдаа (${r.status})`);
  }
  useEffect(() => { load(); }, []); // eslint-disable-line

  function preset(n) { setFrom(daysAgo(n)); setTo(ymd(new Date())); }

  const s = data?.summary;
  return (
    <AppShell>
      <PageHead title="Тайлан" />
      {err && <div className="alert alert-danger">{err}</div>}

      <div className="d-flex gap-2 mb-4 flex-wrap align-items-end d-print-none">
        <div>
          <label className="form-label small mb-0">Эхлэх</label>
          <input type="date" className="form-control form-control-sm" value={from}
            max={to} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <label className="form-label small mb-0">Дуусах</label>
          <input type="date" className="form-control form-control-sm" value={to}
            min={from} onChange={(e) => setTo(e.target.value)} />
        </div>
        <button className="btn btn-primary btn-sm" onClick={load} disabled={loading}>
          {loading ? "Уншиж байна..." : "Харах"}
        </button>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => preset(6)}>7 хоног</button>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => preset(29)}>30 хоног</button>
        <button className="btn btn-outline-secondary btn-sm" onClick={() => preset(89)}>90 хоног</button>
        <button className="btn btn-outline-dark btn-sm ms-auto" onClick={() => window.print()}>Хэвлэх</button>
      </div>

      {data && (
        <>
          <div className="text-muted small mb-3">
            Тайлангийн хугацаа: {data.range.from} — {data.range.to}
          </div>

          {/* Автомат тооцоолол */}
          <div className="row g-3 mb-4">
            <div className="col-6 col-lg-3"><Card title="Нийт хүсэлт" value={s.totalRequests}
              sub={`Баталсан хувь: ${s.approvalRate}%`} /></div>
            <div className="col-6 col-lg-3"><Card title="Идэвхтэй анги" value={s.activeCourses} /></div>
            <div className="col-6 col-lg-3"><Card title="Нийт суудал" value={`${s.totalApproved}/${s.totalSeats}`}
              sub={`Дүүргэлт: ${s.fillPercent}%`} /></div>
            <div className="col-6 col-lg-3"><Card title="Хүсэлт илгээсэн суралцагч" value={data.users.requesters}
              sub={`Бүртгэгдсэн: ${data.users.enrolled}`} /></div>
          </div>

          <div className="row g-4 mb-4">
            <div className="col-lg-6">
              <div className="card card-body h-100">
                <h6>Хүсэлтийн төлөв</h6>
                <HBars rows={STATUS_ROWS.map(([k, label, color]) => ({
                  label, color, value: data.status[k] }))} />
              </div>
            </div>
            <div className="col-lg-6">
              <div className="card card-body h-100">
                <h6>Хэрэглэгчийн мэдээлэл</h6>
                <HBars rows={[
                  { label: "Суралцагч", value: data.users.students, color: "#2563eb" },
                  { label: "Багш",      value: data.users.teachers, color: "#7c3aed" },
                  { label: "Админ",     value: data.users.admins,   color: "#0f766e" },
                ]} />
              </div>
            </div>
          </div>

          <div className="card card-body mb-4">
            <h6>Өдөр тутмын хүсэлт</h6>
            <Columns data={data.daily.map((d) => ({ label: d.date.slice(8), value: d.count }))} />
          </div>

          <div className="card card-body mb-4">
            <h6>Идэвхтэй ангиудын дүүргэлт</h6>
            <HBars max={100} rows={data.fill.map((f) => ({
              label: f.courseName, value: f.percent,
              note: `${f.approved}/${f.seats} (${f.percent}%)`,
              color: fillColor(f.approved, f.seats) === "#111" ? "#6b7280" : fillColor(f.approved, f.seats),
            }))} />
          </div>

          <div className="card card-body">
            <h6>Сургалтын статистик</h6>
            <div className="table-responsive">
              <table className="table table-sm align-middle mb-0">
                <thead>
                  <tr><th>Анги</th><th>Суудал</th><th>Нийт хүсэлт</th>
                    <th>Хүлээгдэж буй</th><th>Баталсан</th><th>Татгалзсан</th></tr>
                </thead>
                <tbody>
                  {data.courses.map((c) => (
                    <tr key={c.courseID}>
                      <td>{c.courseName}</td><td>{c.seats}</td><td><b>{c.total}</b></td>
                      <td>{c.pending}</td><td>{c.approved}</td><td>{c.rejected}</td>
                    </tr>
                  ))}
                  {data.courses.length === 0 && (
                    <tr><td colSpan="6" className="text-center text-muted">Өгөгдөл алга</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
