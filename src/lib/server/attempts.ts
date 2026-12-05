import "server-only";
import { db } from "./db";

/* Slows down password guessing. Counted per key (an address), so nobody can lock another person out. */
const WINDOW_MS = 15 * 60 * 1000;
const MAX = 5;

/** Why another try is not allowed yet, or null. */
export async function blocked(key: string): Promise<string | null> {
  const client = await db();
  const since = Date.now() - WINDOW_MS;
  await client.execute({ sql: "DELETE FROM login_attempts WHERE at < ?", args: [since] });
  const row = (await client.execute({ sql: "SELECT COUNT(*) AS mine, COALESCE(MAX(at), 0) AS last FROM login_attempts WHERE ip = ?", args: [key] })).rows[0];
  const mine = Number(row.mine);
  if (mine >= MAX) return "Too many attempts. Please wait 15 minutes and try again.";
  // each failed try makes the next one wait a little longer (1, 2, 4, 8 seconds)
  const wait = mine ? Math.min(8000, 1000 * 2 ** (mine - 1)) - (Date.now() - Number(row.last)) : 0;
  return wait > 0 ? `Please wait ${Math.ceil(wait / 1000)} seconds before trying again.` : null;
}

export async function failed(key: string) {
  await (await db()).execute({ sql: "INSERT INTO login_attempts (ip, at) VALUES (?, ?)", args: [key, Date.now()] });
}

export async function succeeded(key: string) {
  await (await db()).execute({ sql: "DELETE FROM login_attempts WHERE ip = ?", args: [key] });
}
