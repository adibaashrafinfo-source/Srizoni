// Prints one MySQL statement that creates (or promotes) an ADMIN user in the
// `User` table. Run it on your own machine with your own password, then paste
// the printed SQL into phpMyAdmin. The password is never stored in the repo.
//
// Usage:
//   node scripts/create-admin.mjs <email> <password>
//
// Requires the existing `bcryptjs` dependency. No new packages.

import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";

const [, , rawEmail, password] = process.argv;

function fail(message) {
  console.error(`Error: ${message}`);
  console.error("Usage: node scripts/create-admin.mjs <email> <password>");
  process.exit(1);
}

if (!rawEmail || !password) {
  fail("email and password are both required.");
}

const email = rawEmail.trim().toLowerCase();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (!emailPattern.test(email)) {
  fail("email format looks wrong.");
}

if (password.length < 8) {
  fail("password must be at least 8 characters.");
}

// Same cost factor used by src/app/api/vendor/apply/route.ts.
const passwordHash = await bcrypt.hash(password, 10);

// Prisma's cuid() default is generated in the client, not by MySQL, so the
// raw INSERT must supply an id. A random 25-char id is enough for uniqueness.
const id = "c" + randomBytes(12).toString("hex");

const sqlString = (value) => `'${String(value).replace(/\\/g, "\\\\").replace(/'/g, "''")}'`;

// ON DUPLICATE KEY UPDATE works because User.email is UNIQUE. One statement
// covers both cases: a new admin, or an existing user promoted to ADMIN.
const sql = [
  "INSERT INTO `User` (`id`, `name`, `email`, `passwordHash`, `role`, `createdAt`)",
  `VALUES (${sqlString(id)}, 'Admin', ${sqlString(email)}, ${sqlString(passwordHash)}, 'ADMIN', NOW(3))`,
  "ON DUPLICATE KEY UPDATE `passwordHash` = VALUES(`passwordHash`), `role` = 'ADMIN';",
].join("\n");

console.log("-- Paste this into phpMyAdmin, database zamanspe_srizoni:");
console.log(sql);
