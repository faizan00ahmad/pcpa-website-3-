import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import { directory } from "@/content/directory";
import { applyForm, careerForm, complaintForm, contactForm, renewForm, requestForm, suggestionForm, updateChoice } from "@/features/forms";
import { renewalNo, updateNo } from "../comparison";
import type { FormConfig } from "@/features/RequestForm";
import { db } from "./db";

export type Submission = {
  id: number;
  ref: string;
  kind: string;
  status: string;
  createdAt: string;
  updatedAt: string | null;
  reply: string;
  notes: string;
  data: Record<string, string>;
  /** "sent", "failed", "off" (email not set up) or "" */
  mailStatus: string;
  mailError: string;
  /** when the reply was last emailed to the sender, and why the last try failed */
  repliedAt: string;
  replyError: string;
  /** secret key of the applicant's own PDF download link (membership applications), or "" */
  downloadKey: string;
};

export const kinds = ["Membership application", "Membership renewal", "Complaint", "Suggestion", "Secretariat request", "Message", "Career application"];

/** The form definition for a reference prefix: the server accepts only the fields defined there. */
export const formFor = (prefix: string): FormConfig | undefined => [applyForm, renewForm, complaintForm, suggestionForm, requestForm(), contactForm, careerForm].find((f) => f.prefix === prefix);

export function summaryOf(data: Record<string, string>, kind: string) {
  return (data.subject || data.company || data.person || kind).slice(0, 80);
}

/**
 * The applicant's reference number: the class applied for and 4 random digits, PCPA-C-4821 (Corporate)
 * or PCPA-A-4821 (Associate).
 * Never digits that a member already carries (PCPA-C-1284 and the like), and never one issued before: every number
 * is written down in `meta`, so it stays taken even after its application is deleted.
 */
async function nextPreRef(client: Awaited<ReturnType<typeof db>>, membershipClass: string): Promise<string> {
  const members = (await client.execute("SELECT no FROM members")).rows.map((r) => String(r.no));
  const inUse = new Set([...directory.map((m) => m.no), ...members].flatMap((no) => no.match(/\d{4,}/g) ?? []));
  for (let attempt = 0; attempt < 500; attempt++) {
    const digits = String(randomInt(1000, 10000));
    if (inUse.has(digits)) continue;
    const reference = `PCPA-${membershipClass === "Associate" ? "A" : "C"}-${digits}`;
    // claiming and checking in one statement, so two applications arriving together cannot share a number
    const claimed = await client.execute({ sql: "INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)", args: [`ref:${reference}`, new Date().toISOString()] });
    if (claimed.rowsAffected) return reference;
  }
  throw new Error("No free application reference number could be found.");
}

/**
 * The request number of a renewal or update. It is written down in `meta`, so it is never issued twice,
 * even after its request is deleted.
 */
async function nextRequestNo(client: Awaited<ReturnType<typeof db>>, data: Record<string, string>): Promise<string> {
  if (data.request_type === updateChoice) {
    // counted up in one statement, so two updates arriving together cannot share a number
    const row = (await client.execute("INSERT INTO meta (key, value) VALUES ('serial:update', '1') ON CONFLICT(key) DO UPDATE SET value = CAST(meta.value AS INTEGER) + 1 RETURNING value")).rows[0];
    return updateNo(Number(row.value));
  }
  for (let time = 1; time < 1000; time++) {
    const reference = renewalNo(data.membership, time);
    if (!reference) break;
    const claimed = await client.execute({ sql: "INSERT OR IGNORE INTO meta (key, value) VALUES (?, ?)", args: [`ref:${reference}`, new Date().toISOString()] });
    if (claimed.rowsAffected) return reference;
  }
  throw new Error("No request number could be made for this renewal.");
}

export async function createSubmission(config: FormConfig, data: Record<string, string>): Promise<string> {
  const client = await db();
  if (config.prefix === "MEM") data.pre_ref = await nextPreRef(client, data.membership_class);
  if (config.prefix === "REN") data.pre_ref = await nextRequestNo(client, data);
  // long and random: the 4-digit reference could be guessed, this cannot
  const downloadKey = config.prefix === "MEM" || config.prefix === "REN" ? randomBytes(18).toString("base64url") : "";
  for (let attempt = 0; ; attempt++) {
    const ref = `PCPA-${config.prefix}-${new Date().getFullYear()}-${randomInt(100000, 1000000)}`;
    try {
      await client.execute({ sql: "INSERT INTO submissions (ref, kind, status, created_at, data, download_key) VALUES (?, ?, 'Received', ?, ?, ?)", args: [ref, config.kind, new Date().toISOString(), JSON.stringify(data), downloadKey] });
      return ref;
    } catch (error) {
      if (attempt >= 4) throw error; // a repeated reference number is the only expected failure
    }
  }
}

function read(r: Record<string, unknown>): Submission {
  return {
    id: Number(r.id),
    ref: String(r.ref),
    kind: String(r.kind),
    status: String(r.status),
    createdAt: String(r.created_at),
    updatedAt: r.updated_at ? String(r.updated_at) : null,
    reply: String(r.reply ?? ""),
    notes: String(r.notes ?? ""),
    mailStatus: String(r.mail_status ?? ""),
    mailError: String(r.mail_error ?? ""),
    repliedAt: String(r.replied_at ?? ""),
    replyError: String(r.reply_error ?? ""),
    downloadKey: String(r.download_key ?? ""),
    data: JSON.parse(String(r.data)) as Record<string, string>,
  };
}

export type Filter = { kind?: string; status?: string; q?: string; /** "problem": emails that failed or were never sent */ mail?: string };

/** Text to search for, with the characters LIKE treats specially made literal. */
const literal = (q: string) => `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;

function where({ kind, status, q, mail }: Filter) {
  const parts: string[] = [];
  const args: string[] = [];
  if (kind) parts.push("kind = ?"), args.push(kind);
  if (status) parts.push("status = ?"), args.push(status);
  if (mail === "problem") parts.push("mail_status IN ('failed', 'off')");
  if (q) parts.push("(ref LIKE ? ESCAPE '\\' OR data LIKE ? ESCAPE '\\')"), args.push(literal(q), literal(q));
  return { sql: parts.length ? ` WHERE ${parts.join(" AND ")}` : "", args };
}

export async function listSubmissions(filter: Filter, limit = -1, offset = 0) {
  const client = await db();
  const w = where(filter);
  const [rows, count] = await Promise.all([
    client.execute({ sql: `SELECT * FROM submissions${w.sql} ORDER BY id DESC LIMIT ? OFFSET ?`, args: [...w.args, limit, offset] }),
    client.execute({ sql: `SELECT COUNT(*) AS count FROM submissions${w.sql}`, args: w.args }),
  ]);
  return { rows: rows.rows.map(read), total: Number(count.rows[0].count) };
}

export async function getSubmission(ref: string): Promise<Submission | null> {
  const r = (await (await db()).execute({ sql: "SELECT * FROM submissions WHERE ref = ?", args: [ref] })).rows[0];
  return r ? read(r) : null;
}

/** The application behind a download link. */
export async function getByDownloadKey(key: string): Promise<Submission | null> {
  if (!/^[\w-]{24}$/.test(key)) return null;
  const r = (await (await db()).execute({ sql: "SELECT * FROM submissions WHERE download_key = ?", args: [key] })).rows[0];
  return r ? read(r) : null;
}

export async function updateSubmission(ref: string, status: string, reply: string, notes: string) {
  await (await db()).execute({ sql: "UPDATE submissions SET status = ?, reply = ?, notes = ?, updated_at = ? WHERE ref = ?", args: [status, reply, notes, new Date().toISOString(), ref] });
}

export async function deleteSubmission(ref: string) {
  await (await db()).execute({ sql: "DELETE FROM submissions WHERE ref = ?", args: [ref] });
}

export { contactMatches } from "../contact";
