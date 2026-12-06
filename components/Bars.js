// Нэмэлт сан суулгахгүй, энгийн CSS-ээр зурсан график

// Анги дүүргэлтийн өнгө (requests page-тэй ижил)
export function fillColor(approved, cap) {
  if (!cap) return "#111";
  const p = (approved / cap) * 100;
  if (p < 50) return "#111";
  if (p <= 70) return "#16a34a";
  if (p < 90) return "#ea580c";
  return "#dc2626";
}

// rows: [{ label, value, color?, note? }]   max: бүтэн урт (жишээ нь 100%)
export function HBars({ rows, max }) {
  if (!rows.length) return <div className="text-muted small">Өгөгдөл алга</div>;
  const m = max ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div>
      {rows.map((r, i) => (
        <div key={i} className="mb-2">
          <div className="d-flex justify-content-between small">
            <span>{r.label}</span>
            <b>{r.note ?? r.value}</b>
          </div>
          <div style={{ background: "#e5e7eb", borderRadius: 6, height: 14 }}>
            <div style={{
              width: `${Math.min(100, (r.value / m) * 100)}%`,
              minWidth: r.value > 0 ? 4 : 0,
              height: "100%", borderRadius: 6, background: r.color || "#2563eb",
            }} />
          </div>
        </div>
      ))}
    </div>
  );
}

// data: [{ label, value }]  -- өдрөөр босоо багана
export function Columns({ data, color = "#2563eb" }) {
  if (!data.length) return <div className="text-muted small">Өгөгдөл алга</div>;
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 150, overflowX: "auto" }}>
      {data.map((d, i) => (
        <div key={i} title={`${d.label}: ${d.value}`}
          style={{ flex: "1 0 16px", textAlign: "center", fontSize: 10 }}>
          <div style={{ fontSize: 10, color: "#555" }}>{d.value || ""}</div>
          <div style={{
            height: Math.max(2, (d.value / max) * 100), background: color,
            borderRadius: "3px 3px 0 0",
          }} />
          <div style={{ color: "#777" }}>{d.label}</div>
        </div>
      ))}
    </div>
  );
}
