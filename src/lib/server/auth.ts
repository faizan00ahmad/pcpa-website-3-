import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { hashPassword, passwordMatches, passwordProblem } from "../password";
import { can, type Area } from "../roles";
import { blocked, failed, succeeded } from "./attempts";
import { logAudit } from "./audit";
import { db } from "./db";
import { clientIp } from "./ip";
import { accountByEmail, config, COOKIE, currentUser, HOURS, token, type Account } from "./session";

export { currentUser } from "./session";

export const adminConfigured = () => config() !== null;

/** Compared against when the email is unknown, so the reply takes as long as for a wrong password. */
const nobody = hashPassword("no such account");

export async function signOutEverywhere() {
  await (await db()).execute("INSERT INTO meta (key, value) VALUES ('session_epoch', '1') ON CONFLICT(key) DO UPDATE SET value = CAST(value AS INTEGER) + 1");
  await signOut();
}

async function setSession(account: Account) {
  const expires = Date.now() + HOURS * 3600 * 1000;
  (await cookies()).set(COOKIE, await token(account, expires), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function signIn(email: string, password: string): Promise<{ error: string } | null> {
  if (!config()) return { error: "Admin login is not set up on this server." };
  const ip = await clientIp();
  const wait = await blocked(ip);
  if (wait) return { error: wait };

  const account = await accountByEmail(email.trim().toLowerCase());
  if (!passwordMatches(password, account?.hash ?? nobody) || !account) {
    await failed(ip);
    return { error: "Email or password is not correct." };
  }
  await succeeded(ip);
  await setSession(account);
  await logAudit("Signed in", "", `from ${ip}`, account.email);
  return null;
}

/** The signed-in person changes their own password. Their other sessions end; this one continues. */
export async function changeOwnPassword(current: string, next: string): Promise<string | null> {
  const account = await currentUser();
  const c = config();
  if (!account || !c) return "Please sign in again.";
  const key = `pw:${await clientIp()}`;
  const wait = await blocked(key);
  if (wait) return wait;
  if (!passwordMatches(current, account.hash)) {
    await failed(key);
    return "The current password is not correct.";
  }
  const problem = passwordProblem(next, account.email);
  if (problem) return problem;
  if (next === current) return "The new password is the same as the current one.";
  await succeeded(key);
  const hash = hashPassword(next);
  const client = await db();
  if (account.id === 0)
    await client.execute({ sql: "INSERT INTO meta (key, value) VALUES ('owner_password', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", args: [JSON.stringify({ base: c.hash, hash })] });
  else await client.execute({ sql: "UPDATE users SET hash = ? WHERE id = ?", args: [hash, account.id] });
  await setSession({ ...account, hash });
  await logAudit("Changed own password", "", "", account.email);
  return null;
}

export async function signOut() {
  (await cookies()).delete(COOKIE);
}

/** Whether somebody is signed in and may use this part of the panel. */
export async function isAdmin(area: Area): Promise<boolean> {
  const account = await currentUser();
  return account !== null && can(account.role, area);
}

/** Call at the top of every admin page and admin action. */
export async function requireAdmin(area: Area): Promise<Account> {
  const account = await currentUser();
  if (!account) redirect("/admin/login");
  if (!can(account.role, area)) redirect("/admin?denied=1");
  return account;
}
