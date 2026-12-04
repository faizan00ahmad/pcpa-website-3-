import "server-only";
import { createHmac, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { logAudit } from "./audit";
import { db } from "./db";
import { clientIp } from "./ip";

/*
 * Single administrator. The email and a scrypt hash of the password come from environment variables
 * (see .env.example and scripts/set-admin.mjs); the password itself is never stored.
 */
const COOKIE = "pcpa-admin";
const HOURS = 8;
const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_IP = 5;

function config() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const secret = process.env.SESSION_SECRET;
  return email && hash && secret && secret.length >= 32 ? { email, hash, secret } : null;
}

export const adminConfigured = () => config() !== null;

function passwordMatches(password: string, stored: string) {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const expected = Buffer.from(key, "hex");
  const actual = scryptSync(password, Buffer.from(salt, "hex"), 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** The signature also covers the password hash and a counter, so changing the password or "sign out everywhere" ends every open session. */
const sign = (payload: string, secret: string, hash: string, epoch: string) => createHmac("sha256", secret).update(`${payload}|${hash}|${epoch}`).digest("base64url");

async function sessionEpoch(): Promise<string> {
  const row = (await (await db()).execute("SELECT value FROM meta WHERE key = 'session_epoch'")).rows[0];
  return row ? String(row.value) : "0";
}

export async function signOutEverywhere() {
  await (await db()).execute("INSERT INTO meta (key, value) VALUES ('session_epoch', '1') ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1");
  await signOut();
}

export async function signIn(email: string, password: string): Promise<{ error: string } | null> {
  const c = config();
  if (!c) return { error: "Admin login is not set up on this server." };

  const client = await db();
  const ip = await clientIp();
  const since = Date.now() - WINDOW_MS;
  await client.execute({ sql: "DELETE FROM login_attempts WHERE at < ?", args: [since] });
  // Per address only: a global cap would let anyone lock the real administrator out.
  const row = (await client.execute({ sql: "SELECT COUNT(*) AS mine, COALESCE(MAX(at), 0) AS last FROM login_attempts WHERE ip = ?", args: [ip] })).rows[0];
  const mine = Number(row.mine);
  if (mine >= MAX_PER_IP) return { error: "Too many attempts. Please wait 15 minutes and try again." };
  // each failed try makes the next one wait a little longer (1, 2, 4, 8 seconds)
  const wait = mine ? Math.min(8000, 1000 * 2 ** (mine - 1)) - (Date.now() - Number(row.last)) : 0;
  if (wait > 0) return { error: `Please wait ${Math.ceil(wait / 1000)} seconds before trying again.` };

  // Both checks always run, so the reply time does not reveal whether the email exists.
  const passwordOk = passwordMatches(password, c.hash);
  if (email.trim().toLowerCase() !== c.email || !passwordOk) {
    await client.execute({ sql: "INSERT INTO login_attempts (ip, at) VALUES (?, ?)", args: [ip, Date.now()] });
    return { error: "Email or password is not correct." };
  }
  await client.execute({ sql: "DELETE FROM login_attempts WHERE ip = ?", args: [ip] });
  await logAudit("Signed in", "", `from ${ip}`);

  const expires = Date.now() + HOURS * 3600 * 1000;
  const payload = String(expires);
  (await cookies()).set(COOKIE, `${payload}.${sign(payload, c.secret, c.hash, await sessionEpoch())}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
  return null;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}

export async function isAdmin(): Promise<boolean> {
  const token = (await cookies()).get(COOKIE)?.value;
  const c = config();
  if (!token || !c) return false;
  const [payload, signature = ""] = token.split(".");
  const expected = Buffer.from(sign(payload, c.secret, c.hash, await sessionEpoch()));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual) && Number(payload) > Date.now();
}

/** Call at the top of every admin page and admin action. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin/login");
}
