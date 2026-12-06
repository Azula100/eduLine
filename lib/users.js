import { db } from "./db";
import { AppError } from "./orders";

const ROLE_COL = "userStatus";
const ROLES = ["U", "T", "A"];

// kind: "students" (U) | "staff" (A, T)
export async function listUsers(kind, q = "") {
  const roles = kind === "staff" ? ["A", "T"] : ["U"];
  q = String(q || "").trim();
  const like = `%${q}%`;
  const [rows] = await db.query(
    `SELECT userID, LName, FName, userMail, utas, ${ROLE_COL} AS role
     FROM users
     WHERE ${ROLE_COL} IN (?)
     ${q ? "AND (LName LIKE ? OR FName LIKE ? OR utas LIKE ? OR userMail LIKE ?)" : ""}
     ORDER BY userID DESC`,
    q ? [roles, like, like, like, like] : [roles]);
  return rows;
}

// Багш/админ нэмэх = бүртгэлтэй хэрэглэгчийн эрхийг өөрчлөх (нууц үг хөндөхгүй)
export async function setUserRole(userID, role, actorID) {
  if (!ROLES.includes(role)) throw new AppError("Эрх буруу байна");
  if (Number(userID) === Number(actorID))
    throw new AppError("Өөрийн эрхийг өөрчлөх боломжгүй", 409);

  const [[u]] = await db.query(
    `SELECT ${ROLE_COL} AS role FROM users WHERE userID=?`, [userID]);
  if (!u) throw new AppError("Хэрэглэгч олдсонгүй", 404);

  if (u.role === "A" && role !== "A") {
    const [[{ n }]] = await db.query(
      `SELECT COUNT(*) AS n FROM users WHERE ${ROLE_COL}='A'`);
    if (Number(n) <= 1) throw new AppError("Сүүлчийн админы эрхийг бууруулах боломжгүй", 409);
  }
  await db.query(`UPDATE users SET ${ROLE_COL}=? WHERE userID=?`, [role, userID]);
}

export async function deleteUser(userID, actorID, actorIsAdmin) {
  if (Number(userID) === Number(actorID))
    throw new AppError("Өөрийгөө устгах боломжгүй", 409);

  const [[u]] = await db.query(
    `SELECT ${ROLE_COL} AS role FROM users WHERE userID=?`, [userID]);
  if (!u) throw new AppError("Хэрэглэгч олдсонгүй", 404);
  if (u.role !== "U" && !actorIsAdmin)
    throw new AppError("Админ, багшийг зөвхөн админ устгана", 403);
  if (u.role === "A") {
    const [[{ n }]] = await db.query(
      `SELECT COUNT(*) AS n FROM users WHERE ${ROLE_COL}='A'`);
    if (Number(n) <= 1) throw new AppError("Сүүлчийн админыг устгах боломжгүй", 409);
  }
  try {
    await db.query("DELETE FROM users WHERE userID=?", [userID]);
  } catch (e) {
    if (e.code === "ER_ROW_IS_REFERENCED_2")
      throw new AppError("Хүсэлт, төлбөртэй холбогдсон тул устгах боломжгүй", 409);
    throw e;
  }
}