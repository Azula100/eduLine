import bcrypt from "bcryptjs";
import { db } from "./db";
import { AppError } from "./orders";
import { deleteUser } from "./users";

const ROLE_COL = "userStatus"; 
const PW_COL = "userPsw";       
const hashPassword = (pw) => bcrypt.hash(pw, 10);

function clean(d, needPassword) {
  const LName = String(d.LName || "").trim();
  const FName = String(d.FName || "").trim();
  const RD = String(d.RD || "").trim().toUpperCase();
  const userMail = String(d.userMail || "").trim().toLowerCase();
  const utas = String(d.utas || "").trim();
  const sumRaw = String(d.sumID ?? "").trim();
  const password = String(d.password || "");

  if (!LName || !FName) throw new AppError("Овог, нэр хоосон байна");
  if (!/^[А-ЯӨҮЁA-Z]{2}\d{8}$/.test(RD))
    throw new AppError("Регистрийн дугаар буруу байна (жишээ: АБ12345678)");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userMail)) throw new AppError("И-мэйл буруу байна");
  if (!/^\d{8}$/.test(utas)) throw new AppError("Утасны дугаар 8 оронтой тоо байна");
  if ((needPassword || password) && password.length < 6)
    throw new AppError("Нууц үг дор хаяж 6 тэмдэгт байна");
  let sumID = null;
  if (sumRaw) {
    sumID = Number(sumRaw);
    if (!Number.isInteger(sumID) || sumID <= 0) throw new AppError("Сум/дүүргийн ID буруу байна");
  }
  return { LName, FName, RD, userMail, utas, sumID, password };
}

async function assertUnique(c, excludeID = 0) {
  const [rows] = await db.query(
    `SELECT utas, userMail, RD FROM users
     WHERE (utas=? OR userMail=? OR RD=?) AND userID<>? LIMIT 1`,
    [c.utas, c.userMail, c.RD, excludeID]);
  const r = rows[0];
  if (!r) return;
  if (r.utas === c.utas) throw new AppError("Энэ утасны дугаар бүртгэлтэй байна", 409);
  if (String(r.userMail).toLowerCase() === c.userMail) throw new AppError("Энэ и-мэйл бүртгэлтэй байна", 409);
  throw new AppError("Энэ регистрийн дугаар бүртгэлтэй байна", 409);
}

export async function listTeachers() {
  const [rows] = await db.query(
    `SELECT userID, LName, FName, RD, userMail, utas, sumID, isActive
     FROM users WHERE ${ROLE_COL} = 'T' ORDER BY LName, FName`);
  return rows.map((r) => ({ ...r, isActive: Number(r.isActive) === 1 }));
}

// userID (AUTO_INCREMENT)-ийг DB өөрөө бөглөнө
export async function createTeacher(d) {
  const c = clean(d, true);
  await assertUnique(c);
  const hash = await hashPassword(c.password);
  await db.query(
    `INSERT INTO users (LName, FName, RD, userMail, sumID, utas, ${PW_COL}, regDate, tokenCode, ${ROLE_COL}, isActive)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), '0', 'T', 1)`,
    [c.LName, c.FName, c.RD, c.userMail, c.sumID, c.utas, hash]);
}

async function mustBeTeacher(id) {
  const [[t]] = await db.query(
    `SELECT userID FROM users WHERE userID=? AND ${ROLE_COL}='T'`, [id]);
  if (!t) throw new AppError("Багш олдсонгүй", 404);
}

export async function updateTeacher(id, d) {
  const c = clean(d, false);
  await mustBeTeacher(id);
  await assertUnique(c, id);
  await db.query(
    "UPDATE users SET LName=?, FName=?, RD=?, userMail=?, sumID=?, utas=? WHERE userID=?",
    [c.LName, c.FName, c.RD, c.userMail, c.sumID, c.utas, id]);
  if (c.password)   // хоосон бол нууц үг өөрчлөгдөхгүй
    await db.query(`UPDATE users SET ${PW_COL}=? WHERE userID=?`, [await hashPassword(c.password), id]);
}

export async function setTeacherActive(id, active) {
  await mustBeTeacher(id);
  await db.query("UPDATE users SET isActive=? WHERE userID=?", [active ? 1 : 0, id]);
}

export async function deleteTeacher(id, actorID) {
  await mustBeTeacher(id);
  await deleteUser(id, actorID, true);   // FK-д холбогдсон бол ойлгомжтой алдаа өгнө
}