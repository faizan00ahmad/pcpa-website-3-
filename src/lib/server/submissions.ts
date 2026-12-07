import "server-only";
import { randomInt } from "node:crypto";
import { applyForm, careerForm, complaintForm, contactForm, renewForm, requestForm, suggestionForm } from "@/features/forms";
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
};

export const kinds = ["Membership application", "Membership renewal", "Complaint", "Suggestion", "Secretariat request", "Message", "Career application"];

/** The form definition for a reference prefix: the server accepts only the fields defined there. */
export const formFor = (prefix: string): FormConfig | undefined => [applyForm, renewForm, complaintForm, suggestionForm, requestForm(), contactForm, careerForm].find((f) => f.prefix === prefix);

export function summaryOf(data: Record<string, string>, kind: string) {
  return (data.subject || data.company || data.person || kind).slice(0, 80);
}

/** The next pre-membership reference: PCPA-PRE-001, PCPA-PRE-002 and so on. */
async function nextPreRef(client: Awaited<ReturnType<typeof db>>): Promise<string> {
  const r = (await client.execute("SELECT MAX(CAST(SUBSTR(json_extract(data, '$.pre_ref'), 10) AS INTEGER)) AS n FROM submissions WHERE json_extract(data, '$.pre_ref') IS NOT NULL")).rows[0];
  return `PCPA-PRE-${String(Number(r?.n ?? 0) + 1).padStart(3, "0")}`;
}

export async function createSubmission(config: FormConfig, data: Record<string, string>): Promise<string> {
  const client = await db();
  for (let attempt = 0; ; attempt++) {
    if (config.prefix === "MEM") data.pre_ref = await nextPreRef(client);
    const ref = `PCPA-${config.prefix}-${new Date().getFullYear()}-${randomInt(100000, 1000000)}`;
    try {
      await client.execute({ sql: "INSERT INTO submissions (ref, kind, status, created_at, data) VALUES (?, ?, 'Received', ?, ?)", args: [ref, config.kind, new Date().toISOString(), JSON.stringify(data)] });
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

export async function updateSubmission(ref: string, status: string, reply: string, notes: string) {
  await (await db()).execute({ sql: "UPDATE submissions SET status = ?, reply = ?, notes = ?, updated_at = ? WHERE ref = ?", args: [status, reply, notes, new Date().toISOString(), ref] });
}

export async function deleteSubmission(ref: string) {
  await (await db()).execute({ sql: "DELETE FROM submissions WHERE ref = ?", args: [ref] });
}

export { contactMatches } from "../contact";
