import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import type { Role } from "../roles";
import { db } from "./db";

/*
 * The signed-in person of the admin panel. The owner's email and password hash come from environment variables
 * (see .env.example and scripts/set-admin.mjs); further accounts are kept in the users table.
 */
export const COOKIE = "pcpa-admin";
export const HOURS = 8;

export function config() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const hash = process.env.ADMIN_PASSWORD_HASH;
  const secret = process.env.SESSION_SECRET;
  return email && hash && secret && secret.length >= 32 ? { email, hash, secret } : null;
}

/** id 0 is the owner from the server settings. */
export type Account = { id: number; email: string; name: string; role: Role; hash: string };

/**
 * The owner's password: the one changed in the panel, if any. It is remembered together with the server's own hash,
 * so running set-admin again (a forgotten password) takes over.
 */
export async function ownerHash(base: string): Promise<string> {
  const row = (await (await db()).execute("SELECT value FROM meta WHERE key = 'owner_password'")).rows[0];
  if (!row) return base;
  const saved = JSON.parse(String(row.value)) as { base: string; hash: string };
  return saved.base === base ? saved.hash : base;
}

export async function accountById(id: number): Promise<Account | null> {
  const c = config();
  if (!c) return null;
  if (id === 0) return { id: 0, email: c.email, name: "Owner", role: "owner", hash: await ownerHash(c.hash) };
  const r = (await (await db()).execute({ sql: "SELECT * FROM users WHERE id = ? AND active = 1", args: [id] })).rows[0];
  return r ? { id: Number(r.id), email: String(r.email), name: String(r.name), role: String(r.role) as Role, hash: String(r.hash) } : null;
}

export async function accountByEmail(email: string): Promise<Account | null> {
  const c = config();
  if (!c) return null;
  if (email === c.email) return accountById(0);
  const r = (await (await db()).execute({ sql: "SELECT id FROM users WHERE email = ? AND active = 1", args: [email] })).rows[0];
  return r ? accountById(Number(r.id)) : null;
}

export async function sessionEpoch(): Promise<string> {
  const row = (await (await db()).execute("SELECT value FROM meta WHERE key = 'session_epoch'")).rows[0];
  return row ? String(row.value) : "0";
}

/** The signature also covers the person's password hash and a counter, so changing the password or "sign out everywhere" ends open sessions. */
export const sign = (payload: string, secret: string, hash: string, epoch: string) => createHmac("sha256", secret).update(`${payload}|${hash}|${epoch}`).digest("base64url");

/** The cookie value "expiry.accountId.signature". */
export async function token(account: Account, expires: number): Promise<string> {
  const c = config()!;
  const payload = `${expires}.${account.id}`;
  return `${payload}.${sign(payload, c.secret, account.hash, await sessionEpoch())}`;
}

export async function currentUser(): Promise<Account | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  const c = config();
  if (!value || !c) return null;
  const [expires, id, signature = ""] = value.split(".");
  if (!(Number(expires) > Date.now()) || !/^\d+$/.test(id ?? "")) return null;
  const account = await accountById(Number(id));
  if (!account) return null;
  const expected = Buffer.from(sign(`${expires}.${id}`, c.secret, account.hash, await sessionEpoch()));
  const actual = Buffer.from(signature);
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? account : null;
}
