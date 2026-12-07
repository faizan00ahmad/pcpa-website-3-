import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

/*
 * The Member Directory sits behind one shared HR sign-in (email and password fixed here, on the server only).
 * A correct sign-in sets a signed cookie for a working day; the page shows the directory only with that cookie.
 */
const EMAIL = "hr@pcpa.pk";
const PASSWORD = "hr@pcpa@";
const COOKIE = "pcpa-directory";
const HOURS = 8;

const digest = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));
const key = () => process.env.SESSION_SECRET || `pcpa-directory|${PASSWORD}`;
const sign = (expires: string) => createHmac("sha256", key()).update(`directory|${expires}|${EMAIL}|${PASSWORD}`).digest("base64url");

export function directoryCredentialsOk(email: string, password: string): boolean {
  // both are always compared, so the answer takes the same time whichever one is wrong
  const a = same(email.trim().toLowerCase(), EMAIL);
  const b = same(password, PASSWORD);
  return a && b;
}

export async function grantDirectoryAccess() {
  const expires = String(Date.now() + HOURS * 3600 * 1000);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/membership", maxAge: HOURS * 3600 });
}

export async function revokeDirectoryAccess() {
  (await cookies()).delete({ name: COOKIE, path: "/membership" });
}

export async function hasDirectoryAccess(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [expires, mac] = value.split(".");
  if (!expires || !mac || Number(expires) < Date.now()) return false;
  return same(mac, sign(expires));
}
