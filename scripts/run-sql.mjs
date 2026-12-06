import fs from "fs";
import mysql from "mysql2/promise";

const conn = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER,
  password: process.env.DB_PASS,
  database: process.env.DB_NAME,
  multipleStatements: true,
});

await conn.query(fs.readFileSync("sql/payment.sql", "utf8"));
const [rows] = await conn.query("DESCRIBE payment");
console.table(rows);
await conn.end();