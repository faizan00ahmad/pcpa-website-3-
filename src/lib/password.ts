import { randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";

/* Passwords are never stored: only "saltHex:scryptHex" (the same form scripts/set-admin.mjs writes). */

export const MIN_PASSWORD = 10;

export function hashPassword(password: string): string {
  const salt = randomBytes(16);
  return `${salt.toString("hex")}:${scryptSync(password, salt, 64).toString("hex")}`;
}

export function passwordMatches(password: string, stored: string): boolean {
  const [salt, key] = stored.split(":");
  if (!salt || !key) return false;
  const expected = Buffer.from(key, "hex");
  const actual = scryptSync(password, Buffer.from(salt, "hex"), 64);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** Why this new password is not accepted, or null. */
export function passwordProblem(password: string, email = ""): string | null {
  if (password.length < MIN_PASSWORD) return `Use at least ${MIN_PASSWORD} characters.`;
  if (password.length > 200) return "The password is too long.";
  if (/^(.)\1+$/.test(password) || (email && password.toLowerCase() === email.toLowerCase())) return "Choose a password that is harder to guess.";
  return null;
}

/** A password to hand to a person once; letters and digits that cannot be mistaken for each other. */
export function temporaryPassword(length = 12): string {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length }, () => letters[randomInt(letters.length)]).join("");
}
