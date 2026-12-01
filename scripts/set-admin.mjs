// Sets the admin login. Writes the email, a password HASH and a session secret to .env.local (ignored by Git).
// Usage: npm run set-admin            (asks for email and password)
// On a host without a terminal prompt, set ADMIN_EMAIL and ADMIN_PASSWORD in the environment for this one run.
import { randomBytes, scryptSync } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

let email = process.env.ADMIN_EMAIL;
let password = process.env.ADMIN_PASSWORD;
if (!email || !password) {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  email ||= await rl.question("Admin email: ");
  password ||= await rl.question("Admin password (shown while typing): ");
  rl.close();
}
if (!email.includes("@") || password.length < 8) {
  console.error("Enter a valid email and a password of at least 8 characters.");
  process.exit(1);
}

const salt = randomBytes(16);
const values = {
  ADMIN_EMAIL: email.trim().toLowerCase(),
  ADMIN_PASSWORD_HASH: `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`,
  SESSION_SECRET: randomBytes(32).toString("hex"),
};

const file = ".env.local";
const kept = existsSync(file) ? readFileSync(file, "utf8").split(/\r?\n/).filter((line) => line && !Object.keys(values).some((k) => line.startsWith(`${k}=`))) : [];
writeFileSync(file, [...kept, ...Object.entries(values).map(([k, v]) => `${k}=${v}`), ""].join("\n"));
console.log(`Saved to ${file}. On Vercel or cPanel, copy these three values into the environment variables settings.`);
if (password.length < 12) console.warn("Warning: this password is short. Use at least 12 characters on the live website.");
