import { db } from "./db";
import { AppError } from "./orders";

// users хүснэгтийн эрхийн багана (/api/me дахь userStatus-тай ижил). Таны DB-д өөр бол энд солино.
const ROLE_COL = "userStatus";

const RE = /^\d{4}-\d{2}-\d{2}$/;
const ymd = (d) => d.toISOString().slice(0, 10);

function parseRange(from, to) {
  if ((from && !RE.test(from)) || (to && !RE.test(to)))
    throw new AppError("Огнооны хэлбэр буруу (YYYY-MM-DD)");
  const end = to || ymd(new Date());
  const start = from || ymd(new Date(new Date(end).getTime() - 29 * 864e5));
  if (start > end) throw new AppError("Эхлэх огноо төгсгөлөөс хойно байна");
  if ((new Date(end) - new Date(start)) / 864e5 > 366)
    throw new AppError("Интервал 1 жилээс хэтрэхгүй");
  return { start, end };
}

function eachDay(start, end) {
  const out = [];
  for (let t = new Date(start).getTime(); t <= new Date(end).getTime(); t += 864e5)
    out.push(ymd(new Date(t)));
  return out;
}

const WHERE = "orderDate >= ? AND orderDate < DATE_ADD(?, INTERVAL 1 DAY)";

export async function getReport(from, to) {
  const { start, end } = parseRange(from, to);
  const p = [start, end];

  // i. Хүсэлтийн төлөвөөр
  const [st] = await db.query(
    `SELECT orderStatus, COUNT(*) AS n FROM orders WHERE ${WHERE} GROUP BY orderStatus`, p);
  const status = { pending: 0, approved: 0, rejected: 0 };
  st.forEach((r) => { status[r.orderStatus] = Number(r.n); });

  // Өдөр бүрийн хүсэлт (хоосон өдрийг 0-ээр нөхнө)
  const [dl] = await db.query(
    `SELECT DATE_FORMAT(orderDate, '%Y-%m-%d') AS d, COUNT(*) AS n
     FROM orders WHERE ${WHERE} GROUP BY d`, p);
  const byDay = Object.fromEntries(dl.map((r) => [r.d, Number(r.n)]));
  const daily = eachDay(start, end).map((d) => ({ date: d, count: byDay[d] || 0 }));

  // ii. Хэрэглэгчийн мэдээлэл
  const [roles] = await db.query(
    `SELECT ${ROLE_COL} AS role, COUNT(*) AS n FROM users GROUP BY ${ROLE_COL}`);
  const rc = Object.fromEntries(roles.map((r) => [r.role, Number(r.n)]));
  const [[act]] = await db.query(
    `SELECT COUNT(DISTINCT orderUserID) AS requesters,
            COUNT(DISTINCT CASE WHEN orderStatus='approved' THEN orderUserID END) AS enrolled
     FROM orders WHERE ${WHERE}`, p);
  const users = {
    students: rc.U || 0, teachers: rc.T || 0, admins: rc.A || 0,
    requesters: Number(act.requesters), enrolled: Number(act.enrolled),
  };

  // iii. Сургалтын статистик (сонгосон интервалд ирсэн хүсэлтээр)
  const [cs] = await db.query(
    `SELECT c.courseID, c.courseName, c.suudalToo,
            COUNT(o.orderID) AS total,
            COALESCE(SUM(o.orderStatus='pending'), 0)  AS pending,
            COALESCE(SUM(o.orderStatus='approved'), 0) AS approved,
            COALESCE(SUM(o.orderStatus='rejected'), 0) AS rejected
     FROM course c
     LEFT JOIN orders o ON o.courseID = c.courseID
          AND o.orderDate >= ? AND o.orderDate < DATE_ADD(?, INTERVAL 1 DAY)
     WHERE c.isStatus = 'Y'
     GROUP BY c.courseID, c.courseName, c.suudalToo
     ORDER BY total DESC, c.courseName`, p);
  const courses = cs.map((r) => ({
    courseID: r.courseID, courseName: r.courseName, seats: Number(r.suudalToo),
    total: Number(r.total), pending: Number(r.pending),
    approved: Number(r.approved), rejected: Number(r.rejected),
  }));

  // iv. Идэвхтэй ангиудын дүүргэлт (одоогийн байдлаар, огноонд хамаарахгүй)
  const [fl] = await db.query(
    `SELECT c.courseID, c.courseName, c.suudalToo,
            (SELECT COUNT(*) FROM orders a
              WHERE a.courseID = c.courseID AND a.orderStatus='approved') AS approvedCount
     FROM course c WHERE c.isStatus = 'Y' ORDER BY c.courseName`);
  const fill = fl.map((r) => {
    const seats = Number(r.suudalToo), approved = Number(r.approvedCount);
    return { courseID: r.courseID, courseName: r.courseName, seats, approved,
             percent: seats ? Math.round((approved / seats) * 100) : 0 };
  });
  const totalSeats = fill.reduce((s, r) => s + r.seats, 0);
  const totalApproved = fill.reduce((s, r) => s + r.approved, 0);

  return {
    range: { from: start, to: end },
    status, daily, users, courses, fill,
    summary: {
      totalRequests: status.pending + status.approved + status.rejected,
      activeCourses: fill.length,
      totalSeats, totalApproved,
      fillPercent: totalSeats ? Math.round((totalApproved / totalSeats) * 100) : 0,
      approvalRate: (status.approved + status.rejected)
        ? Math.round((status.approved / (status.approved + status.rejected)) * 100) : 0,
    },
  };
}
