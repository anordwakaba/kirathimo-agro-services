import "dotenv/config";
import bcrypt from "bcryptjs";
import { pool } from "./db.js";

const name = process.env.SEED_ADMIN_NAME;
const email = process.env.SEED_ADMIN_EMAIL?.toLowerCase();
const password = process.env.SEED_ADMIN_PASSWORD;

if (!name || !email || !password || password.length < 12) {
  console.error("Set SEED_ADMIN_NAME, SEED_ADMIN_EMAIL and a password of at least 12 characters.");
  process.exit(1);
}
try {
  const hash = await bcrypt.hash(password, 12);
  await pool.query(
    `INSERT INTO staff(full_name,email,password_hash,role)
     VALUES($1,$2,$3,'owner')
     ON CONFLICT(email) DO NOTHING`,
    [name, email, hash]
  );
  console.log("Owner account seeded (existing email was left unchanged).");
} finally {
  await pool.end();
}
