import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { hashPassword, passwordMatches, passwordProblem } from "../password";
import { blocked, failed, succeeded } from "./attempts";
import { logAudit } from "./audit";
import { getMemberRecord, type MemberRecord } from "./content";
import { db } from "./db";
import { clientIp } from "./ip";
import { sessionEpoch } from "./session";

/*
 * The Member Portal. The office switches access on for a member and hands over a password; the member signs in
 * with the membership number. Only a hash of the password is stored.
 */
const COOKIE = "pcpa-member";
const HOURS = 4;
const nobody = hashPassword("no such member");

function secret() {
  const s = process.env.SESSION_SECRET;
  return s && s.length >= 32 ? s : null;
}

export const portalConfigured = () => secret() !== null;

const sign = (payload: string, key: string, hash: string, epoch: string) => createHmac("sha256", key).update(`member|${payload}|${hash}|${epoch}`).digest("base64url");

async function hashOf(id: number): Promise<string> {
  const r = (await (await db()).execute({ sql: "SELECT portal_hash FROM members WHERE id = ?", args: [id] })).rows[0];
  return r ? String(r.portal_hash ?? "") : "";
}

export async function setPortalPassword(id: number, password: string | null) {
  await (await db()).execute({ sql: "UPDATE members SET portal_hash = ? WHERE id = ?", args: [password === null ? "" : hashPassword(password), id] });
}

async function setSession(id: number, hash: string) {
  const expires = Date.now() + HOURS * 3600 * 1000;
  const payload = `${expires}.${id}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload, secret()!, hash, await sessionEpoch())}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/portal",
    expires: new Date(expires),
  });
}

export async function memberSignIn(number: string, password: string): Promise<string | null> {
  if (!secret()) return "The Member Portal is not set up on this server.";
  const key = `m:${await clientIp()}`;
  const wait = await blocked(key);
  if (wait) return wait;
  const no = number.trim().toUpperCase().slice(0, 30);
  const r = (await (await db()).execute({ sql: "SELECT id, portal_hash FROM members WHERE UPPER(no) = ? AND portal_hash != ''", args: [no] })).rows[0];
  if (!passwordMatches(password, r ? String(r.portal_hash) : nobody) || !r) {
    await failed(key);
    return "Membership number or password is not correct.";
  }
  await succeeded(key);
  await setSession(Number(r.id), String(r.portal_hash));
  return null;
}

export async function memberSignOut() {
  (await cookies()).delete({ name: COOKIE, path: "/portal" });
}

export async function currentMember(): Promise<MemberRecord | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  const key = secret();
  if (!value || !key) return null;
  const [expires, id, signature = ""] = value.split(".");
  if (!(Number(expires) > Date.now()) || !/^\d+$/.test(id ?? "")) return null;
  const hash = await hashOf(Number(id));
  if (!hash) return null;
  const expected = Buffer.from(sign(`${expires}.${id}`, key, hash, await sessionEpoch()));
  const actual = Buffer.from(signature);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return getMemberRecord(Number(id));
}

export async function memberChangePassword(current: string, next: string): Promise<string | null> {
  const member = await currentMember();
  if (!member) return "Please sign in again.";
  const key = `m:${await clientIp()}`;
  const wait = await blocked(key);
  if (wait) return wait;
  if (!passwordMatches(current, await hashOf(member.id))) {
    await failed(key);
    return "The current password is not correct.";
  }
  const problem = passwordProblem(next, member.email);
  if (problem) return problem;
  await succeeded(key);
  await setPortalPassword(member.id, next);
  await setSession(member.id, await hashOf(member.id));
  await logAudit("Member changed portal password", member.no, "", `member ${member.no}`);
  return null;
}

export type MemberRequest = { ref: string; kind: string; status: string; createdAt: string; reply: string };

/**
 * What this member has sent: renewal requests carrying their number, and anything sent from their recorded email.
 * Only the reference, status and the office's reply are shown, never what somebody else typed.
 */
export async function memberRequests(member: MemberRecord): Promise<MemberRequest[]> {
  const rows = (
    await (await db()).execute({
      sql: `SELECT COALESCE(json_extract(data, '$.pre_ref'), ref) AS ref, kind, status, created_at, reply FROM submissions
            WHERE (kind = 'Membership renewal' AND UPPER(json_extract(data, '$.membership')) = ?1)
               OR (?2 != '' AND LOWER(TRIM(json_extract(data, '$.email'))) = ?2)
            ORDER BY id DESC LIMIT 50`,
      args: [member.no.toUpperCase(), (member.email ?? "").trim().toLowerCase()],
    })
  ).rows;
  return rows.map((r) => ({ ref: String(r.ref), kind: String(r.kind), status: String(r.status), createdAt: String(r.created_at), reply: String(r.reply ?? "") }));
}
