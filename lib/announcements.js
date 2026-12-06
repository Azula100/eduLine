// -> lib/announcements.js
import { db } from "./db";
import { AppError } from "./orders";

const TARGETS = ["ALL", "USERS", "COURSE"];

async function clean(d) {
  const title = String(d.title || "").trim();
  const content = String(d.content || "").trim();
  const targetType = String(d.targetType || "ALL").toUpperCase();
  if (!title) throw new AppError("Гарчиг хоосон байна");
  if (title.length > 200) throw new AppError("Гарчиг хэт урт байна");
  if (!content) throw new AppError("Агуулга хоосон байна");
  if (!TARGETS.includes(targetType)) throw new AppError("Хүлээн авагч буруу байна");

  let courseID = null;
  if (targetType === "COURSE") {
    courseID = Number(d.courseID);
    if (!courseID) throw new AppError("Анги сонгоно уу");
    const [[c]] = await db.query("SELECT courseID FROM course WHERE courseID=?", [courseID]);
    if (!c) throw new AppError("Анги олдсонгүй", 404);
  }
  return { title, content, targetType, courseID };
}

// Хэн юу харах вэ:
//  - Админ/Багш: бүх идэвхтэй зарлал
//  - Нэвтэрсэн суралцагч: ALL + USERS + өөрийн баталгаажсан ангийн (COURSE) зарлал
//  - Нэвтрээгүй: зөвхөн ALL
export async function listNotices(userID, isStaff) {
  let where, params = [];
  if (isStaff) where = "1=1";
  else if (userID) {
    where = `(n.targetType IN ('ALL','USERS')
              OR (n.targetType='COURSE' AND n.courseID IN
                   (SELECT courseID FROM orders WHERE orderUserID=? AND orderStatus='approved')))`;
    params = [userID];
  } else where = "n.targetType='ALL'";

  const [rows] = await db.query(
    `SELECT n.notificationID, n.title, n.content, n.targetType, n.courseID,
            c.courseName, u.LName, u.FName,
            DATE_FORMAT(n.createdDate, '%Y-%m-%d %H:%i') AS createdDate
     FROM notification n
     LEFT JOIN course c ON c.courseID = n.courseID
     LEFT JOIN users  u ON u.userID   = n.createdBy
     WHERE n.isActive = 1 AND ${where}
     ORDER BY n.createdDate DESC, n.notificationID DESC`, params);
  return rows;
}

export async function listCourseOptions() {
  const [rows] = await db.query(
    "SELECT courseID, courseName FROM course WHERE isStatus='Y' ORDER BY courseName");
  return rows;
}

export async function createAnnouncement(authorID, d) {
  const c = await clean(d);
  await db.query(
    `INSERT INTO notification (title, content, targetType, courseID, createdBy, createdDate, isActive)
     VALUES (?, ?, ?, ?, ?, NOW(), 1)`,
    [c.title, c.content, c.targetType, c.courseID, authorID]);
}

export async function updateAnnouncement(id, d) {
  const c = await clean(d);
  const [r] = await db.query(
    `UPDATE notification SET title=?, content=?, targetType=?, courseID=?
     WHERE notificationID=? AND isActive=1`,
    [c.title, c.content, c.targetType, c.courseID, id]);
  if (!r.affectedRows) throw new AppError("Зарлал олдсонгүй", 404);
}

// Бүр мөсөн устгахгүй, isActive=0 болгоно
export async function deleteAnnouncement(id) {
  const [r] = await db.query(
    "UPDATE notification SET isActive=0 WHERE notificationID=? AND isActive=1", [id]);
  if (!r.affectedRows) throw new AppError("Зарлал олдсонгүй", 404);
}