import { db } from "./db";

// Суралцагчийн өөрийн бүх хүсэлт + ангийн мэдээлэл
export async function listMyCourses(userID) {
  const [rows] = await db.query(
    `SELECT o.orderID, o.orderStatus, c.courseID, c.courseName,
            DATE_FORMAT(o.orderDate,  '%Y-%m-%d %H:%i') AS orderDate,
            DATE_FORMAT(o.actionDate, '%Y-%m-%d %H:%i') AS actionDate
     FROM orders o
     JOIN course c ON c.courseID = o.courseID
     WHERE o.orderUserID = ?
     ORDER BY o.orderDate DESC, o.orderID DESC`, [userID]);
  return rows;
}
