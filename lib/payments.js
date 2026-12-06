import crypto from "crypto";
import { db } from "./db";
import { AppError } from "./orders";

// Төлбөрийн тооцоо = ангийн үнэ (course.price) - төлөгдсөн (payStatus='paid') нийлбэр
// Тооцоонд зөвхөн баталсан (approved) хүсэлтүүд орно.

// method: cash | transfer | qpay (QR). payStatus, qrToken багана нэмэгдсэн (sql/payment.sql)

// ===== Админ: бүх баталсан хүсэлтийн төлбөрийн тооцоо =====
export async function listBalances(q = "") {
  q = String(q || "").trim();
  const like = `%${q}%`;
  const [rows] = await db.query(
    `SELECT o.orderID, o.orderUserID, u.LName, u.FName, u.utas,
            c.courseID, c.courseName, c.price,
            COALESCE((SELECT SUM(p.amount) FROM payment p
                      WHERE p.orderID = o.orderID AND p.payStatus = 'paid'), 0) AS paid,
            COALESCE((SELECT SUM(p.amount) FROM payment p
                      WHERE p.orderID = o.orderID AND p.payStatus = 'pending'), 0) AS pendingAmount,
            (SELECT DATE_FORMAT(MAX(p.paidDate), '%Y-%m-%d %H:%i') FROM payment p
              WHERE p.orderID = o.orderID AND p.payStatus = 'paid') AS lastPaid
     FROM orders o
     JOIN users  u ON u.userID   = o.orderUserID
     JOIN course c ON c.courseID = o.courseID
     WHERE o.orderStatus = 'approved'
     ${q ? "AND (u.LName LIKE ? OR u.FName LIKE ? OR u.utas LIKE ? OR c.courseName LIKE ?)" : ""}
     ORDER BY o.orderID DESC`,
    q ? [like, like, like, like] : []);

  const list = rows.map((r) => {
    const price = Number(r.price), paid = Number(r.paid);
    return { ...r, price, paid, pendingAmount: Number(r.pendingAmount),
             balance: Math.max(0, price - paid),
             state: paid <= 0 ? "unpaid" : paid >= price ? "paid" : "partial" };
  });
  const summary = {
    expected: list.reduce((t, r) => t + r.price, 0),
    paid: list.reduce((t, r) => t + r.paid, 0),
    balance: list.reduce((t, r) => t + r.balance, 0),
    unpaid: list.filter((r) => r.state === "unpaid").length,
    partial: list.filter((r) => r.state === "partial").length,
    fullyPaid: list.filter((r) => r.state === "paid").length,
  };
  return { list, summary };
}

// Нэг хүсэлтийн төлбөрийн түүх
export async function listPayments(orderID) {
  const [rows] = await db.query(
    `SELECT p.paymentID AS payID, p.orderID, p.amount, p.method, p.payStatus, p.note,
            DATE_FORMAT(p.paidDate, '%Y-%m-%d %H:%i') AS paidDate,
            CONCAT(COALESCE(a.LName,''), ' ', COALESCE(a.FName,'')) AS adminName
     FROM payment p LEFT JOIN users a ON a.userID = p.createdBy
     WHERE p.orderID = ? ORDER BY p.paymentID DESC`, [orderID]);
  return rows.map((r) => ({ ...r, amount: Number(r.amount) }));
}

// Төлбөр шалгах: баталсан хүсэлт, үлдэгдлээс хэтрэхгүй байх (conn нь FOR UPDATE түгжээтэй)
async function lockedBalance(conn, orderID) {
  const [[o]] = await conn.query(
    `SELECT o.orderStatus, o.orderUserID, c.price FROM orders o
     JOIN course c ON c.courseID = o.courseID WHERE o.orderID = ? FOR UPDATE`, [orderID]);
  if (!o) throw new AppError("Хүсэлт олдсонгүй", 404);
  if (o.orderStatus !== "approved")
    throw new AppError("Зөвхөн баталсан хүсэлтэд төлбөр бүртгэнэ", 409);
  const [[{ paid }]] = await conn.query(
    "SELECT COALESCE(SUM(amount),0) AS paid FROM payment WHERE orderID=? AND payStatus='paid'", [orderID]);
  return { userID: o.orderUserID, price: Number(o.price), paid: Number(paid),
           balance: Number(o.price) - Number(paid) };
}

function checkAmount(amount, balance) {
  const n = Number(amount);
  if (!Number.isInteger(n) || n <= 0) throw new AppError("Дүн буруу байна");
  if (n > balance) throw new AppError(`Дүн үлдэгдлээс (${balance}₮) хэтэрсэн байна`, 409);
  return n;
}

// ===== Админ: төлбөр бүртгэх (бэлнээр / шилжүүлгээр) =====
export async function registerPayment({ orderID, amount, method, note }, adminID) {
  if (!["cash", "transfer"].includes(method)) throw new AppError("Төлбөрийн төрөл буруу байна");
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const b = await lockedBalance(conn, orderID);
    const n = checkAmount(amount, b.balance);
    await conn.query(
      `INSERT INTO payment (orderID, amount, method, payStatus, paidDate, createdBy, note)
       VALUES (?,?,?, 'paid', NOW(), ?, ?)`,
      [orderID, n, method, adminID, (note || "").trim().slice(0, 255) || null]);
    await conn.commit();
  } catch (e) { await conn.rollback(); throw e; }
  finally { conn.release(); }
}

// ===== Админ: төлбөр цуцлах (устгахгүй, түүх хадгална) =====
export async function cancelPayment(payID, adminID) {
  const [r] = await db.query(
    "UPDATE payment SET payStatus='cancelled' WHERE paymentID=? AND payStatus<>'cancelled'",
    [payID]);
  if (!r.affectedRows) throw new AppError("Төлбөр олдсонгүй эсвэл аль хэдийн цуцлагдсан", 404);
}

// ===== Банкны QR төлбөр (Хаан банк) =====
// Суралцагч дансны QR-ээр төлөөд "Төлсөн" дарахад pending мөр үүснэ.
// Админ банкны хуулгаа шалгаж баталгаажуулснаар 'paid' болно.
export const payRef = (payID) => `EDU${payID}`;     // гүйлгээний утга

export async function createQrPayment(orderID, userID, amount) {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const b = await lockedBalance(conn, orderID);
    if (Number(b.userID) !== Number(userID)) throw new AppError("Эрх хүрэхгүй байна", 403);
    if (b.balance <= 0) throw new AppError("Төлбөр бүрэн төлөгдсөн байна", 409);
    const n = amount == null || amount === "" ? b.balance : checkAmount(amount, b.balance);

    // Өмнөх шалгагдаагүй мэдэгдлийг цуцалж, шинийг үүсгэнэ
    await conn.query(
      "UPDATE payment SET payStatus='cancelled' WHERE orderID=? AND method='qpay' AND payStatus='pending'",
      [orderID]);
    const token = crypto.randomBytes(16).toString("hex");
    const [r] = await conn.query(
      `INSERT INTO payment (orderID, amount, method, payStatus, paidDate, createdBy, qrToken, note)
       VALUES (?,?, 'qpay', 'pending', NOW(), ?, ?, 'Суралцагч Хаан банкны QR-ээр төлсөн гэж мэдэгдсэн')`,
      [orderID, n, userID, token]);
    await conn.commit();
    return { payID: r.insertId, amount: n, reference: payRef(r.insertId) };
  } catch (e) { await conn.rollback(); throw e; }
  finally { conn.release(); }
}

// Суралцагч өөрийн QR төлбөрийн төлөв харна
export async function qrStatus(payID, userID) {
  const [[p]] = await db.query(
    `SELECT p.paymentID AS payID, p.payStatus, p.amount FROM payment p
     JOIN orders o ON o.orderID = p.orderID
     WHERE p.paymentID=? AND p.method='qpay' AND o.orderUserID=?`, [payID, userID]);
  if (!p) throw new AppError("Төлбөр олдсонгүй", 404);
  return { payID: p.payID, status: p.payStatus, amount: Number(p.amount) };
}

// QR төлбөрийг 'paid' болгох: админ эсвэл банкны callback (token-оор)
export async function confirmQrPayment({ payID = null, token = null }, adminID = null) {
  const [r] = await db.query(
    `UPDATE payment SET payStatus='paid', paidDate=NOW()
     WHERE method='qpay' AND payStatus='pending' AND ${token ? "qrToken=?" : "paymentID=?"}`,
    [token || payID]);
  if (!r.affectedRows) throw new AppError("Хүлээгдэж буй QR төлбөр олдсонгүй", 404);
}

// Суралцагч: өөрийн төлбөрийн тооцоо (Миний сургалтууд хуудсанд)
export async function myBalances(userID) {
  const [rows] = await db.query(
    `SELECT o.orderID, c.courseName, c.price,
            COALESCE((SELECT SUM(p.amount) FROM payment p
                      WHERE p.orderID=o.orderID AND p.payStatus='paid'),0) AS paid
     FROM orders o JOIN course c ON c.courseID=o.courseID
     WHERE o.orderUserID=? AND o.orderStatus='approved'`, [userID]);
  return rows.map((r) => ({ orderID: r.orderID, courseName: r.courseName,
    price: Number(r.price), paid: Number(r.paid),
    balance: Math.max(0, Number(r.price) - Number(r.paid)) }));
}