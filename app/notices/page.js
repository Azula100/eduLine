"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import PageHead from "@/components/PageHead";
import { api } from "@/components/http";

const AUD = {
  ALL: { text: "Бүх нийтэд", bg: "#dbeafe", color: "#1e40af" },
  USERS: { text: "Хэрэглэгчдэд", bg: "#ede9fe", color: "#5b21b6" },
  COURSE: { text: "Таны анги", bg: "#dcfce7", color: "#166534" },
};

export default function NoticesPage() {
  const [list, setList] = useState(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    api("/api/zarlal/mine").then((r) => {
      if (r.ok) setList(r.data); else setErr(r.data.error || `Алдаа (${r.status})`);
    });
  }, []);

  return (
    <>
      <PageHead title="Зарлал" />
      {err && <div className="alert alert-danger">{err}</div>}
      {list && list.length === 0 && <div className="text-muted">Одоогоор зарлал байхгүй байна</div>}
      <div className="d-grid gap-3">
        {(list || []).map((z) => {
          const a = AUD[z.audience] || AUD.ALL;
          return (
            <div key={z.zarlalID} style={{ background: "#fff", borderRadius: 14, padding: "16px 20px",
              boxShadow: "0 2px 10px rgba(13,75,181,.08)" }}>
              <div className="d-flex justify-content-between flex-wrap gap-2">
                <b style={{ fontSize: 17, color: "#0d2a6b" }}>{z.title}</b>
                <span className="text-muted small">{z.zarlalDate}</span>
              </div>
              <div style={{ margin: "8px 0", whiteSpace: "pre-wrap" }}>{z.content}</div>
              <span style={{ background: a.bg, color: a.color, borderRadius: 999, padding: "3px 10px",
                fontSize: 12, fontWeight: 600 }}>
                {a.text}{z.audience === "COURSE" && z.courseName ? ` · ${z.courseName}` : ""}
              </span>
            </div>
          );
        })}
      </div>
      {list && <div className="small text-muted mt-3">
        Нэвтрээгүй бол зөвхөн нийтийн зарлал харагдана. <Link href="/login">Нэвтрэх</Link>
      </div>}
    </>
  );
}
