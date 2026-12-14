import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/*
 * The Member Directory sits behind one shared HR sign-in (email and password fixed here, on the server only).
 * Nothing is remembered: the members are sent only in the answer to a correct sign-in, so a reload
 * or a visit to another page asks again.
 */
const EMAIL = "hr@pcpa.pk";
const PASSWORD = "hr@pcpa@";
const digest = (s: string) => createHash("sha256").update(s).digest();
const same = (a: string, b: string) => timingSafeEqual(digest(a), digest(b));

export function directoryCredentialsOk(email: string, password: string): boolean {
  // both are always compared, so the answer takes the same time whichever one is wrong
  const a = same(email.trim().toLowerCase(), EMAIL);
  const b = same(password, PASSWORD);
  return a && b;
}
