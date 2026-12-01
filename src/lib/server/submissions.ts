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
};

export const kinds = ["Membership application", "Membership renewal", "Complaint", "Suggestion", "Secretariat request", "Message", "Career application"];

/** The form definition for a reference prefix: the server accepts only the fields defined there. */
export const formFor = (prefix: string): FormConfig | undefined => [applyForm, renewForm, complaintForm, suggestionForm, requestForm(), contactForm, careerForm].find((f) => f.prefix === prefix);

export function summaryOf(data: Record<string, string>, kind: string) {
  return (data.subject || data.company || data.person || kind).slice(0, 80);
}

export async function createSubmission(config: FormConfig, data: Record<string, string>): Promise<string> {
  const client = await db();
  for (let attempt = 0; ; attempt++) {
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
    data: JSON.parse(String(r.data)) as Record<string, string>,
  };
}

export type Filter = { kind?: string; status?: string; q?: string };

function where({ kind, status, q }: Filter) {
  const parts: string[] = [];
  const args: string[] = [];
  if (kind) parts.push("kind = ?"), args.push(kind);
  if (status) parts.push("status = ?"), args.push(status);
  if (q) parts.push("(ref LIKE ? OR data LIKE ?)"), args.push(`%${q}%`, `%${q}%`);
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

/**
 * The email addresses and phone numbers written in a piece of text. Phone numbers are cut to their last 10 digits,
 * so 0300… and +92 300… are the same number.
 */
function contactsIn(text: string) {
  const words = text.toLowerCase().split(/[\s,;/|]+/);
  const phones = (text.match(/\d[\d\s()-]{7,}\d/g) ?? []).map((p) => p.replace(/\D/g, "")).filter((p) => p.length >= 10);
  return [...words.filter((w) => w.includes("@")), ...phones.map((p) => p.slice(-10))];
}

/** Whether `typed` holds an email address or phone number that was given with the submission. */
export function contactMatches(data: Record<string, string>, typed: string) {
  const given = new Set(contactsIn([data.email, data.mobile, data.ceo_whatsapp, data.contact].filter(Boolean).join(" , ")));
  // At most two (an email and a mobile), so one request cannot try a whole list of guesses.
  return contactsIn(typed.slice(0, 200)).slice(0, 2).some((c) => given.has(c));
}
