"use server";

import type { InStatement } from "@libsql/client";
import { logAudit } from "@/lib/server/audit";
import { invalidate, tags } from "@/lib/server/cache";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { temporaryPassword } from "@/lib/password";
import { requireAdmin } from "@/lib/server/auth";
import { toMember } from "@/lib/server/content";
import { parseCsv } from "@/lib/server/csv";
import { db } from "@/lib/server/db";
import { chosen, removeUpload, saveUpload, UploadError } from "@/lib/server/files";
import { setPortalPassword } from "@/lib/server/portal";
import { bin } from "@/lib/server/trash";
import { dateOk, feeYearOk, memberStatuses } from "@/lib/members";
import type { ActionResult } from "../ActionForm";

type Fields = { no: string; cls: string; company: string; city: string; person: string; email: string };
type Office = { status: string; joined: string; fee_year: string; paid_on: string };
const officeColumns = ["status", "joined", "fee_year", "paid_on"] as const;

function checkOffice(o: Partial<Office>): string | null {
  if (o.status !== undefined && !(memberStatuses as readonly string[]).includes(o.status)) return "status must be Active, Lapsed or Suspended";
  if (!dateOk(o.joined ?? "")) return "the joining date must be written YYYY-MM-DD";
  if (!feeYearOk(o.fee_year ?? "")) return "the fee year must look like 2026 or 2026-27";
  if (!dateOk(o.paid_on ?? "")) return "the payment date must be written YYYY-MM-DD";
  return null;
}

function check(m: Fields): string | null {
  if (!m.no) return "the membership number is missing";
  if (m.no.length > 30) return "the membership number is too long";
  if (m.cls !== "Corporate" && m.cls !== "Associate") return "class must be Corporate or Associate";
  if (!m.company) return "the company name is missing";
  if (m.email && !/^[^\s@]+@[^\s@]+$/.test(m.email)) return "the email address is not valid";
  return null;
}

const find = async (id: number) => {
  const row = (await (await db()).execute({ sql: "SELECT * FROM members WHERE id = ?", args: [id] })).rows[0];
  return row ? toMember(row) : null;
};

export async function saveMember(form: FormData) {
  await requireAdmin("office");
  const text = (name: string) => String(form.get(name) ?? "").trim().slice(0, 200);
  const m: Fields = { no: text("no").toUpperCase(), cls: text("cls"), company: text("company"), city: text("city"), person: text("person"), email: text("email") };
  const office: Office = { status: text("status") || "Active", joined: text("joined"), fee_year: text("fee_year"), paid_on: text("paid_on") };
  const problem = check(m) ?? checkOffice(office);
  if (problem) return { error: `Please correct: ${problem}.` };

  const id = Number(form.get("id")) || 0;
  const current = id ? await find(id) : null;
  const client = await db();
  const clash = await client.execute({ sql: "SELECT company FROM members WHERE UPPER(no) = ? AND id != ?", args: [m.no, id] });
  if (clash.rows.length) return { error: `Membership number ${m.no} already belongs to ${clash.rows[0].company}.` };

  let photo = form.get("removePhoto") === "on" ? null : (current?.photo ?? null);
  const upload = chosen(form.get("photo"));
  try {
    if (upload) photo = await saveUpload(upload, "images");
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    throw error;
  }

  const values = [m.no, m.cls, m.company, m.city, m.person || null, m.email || null, photo, ...officeColumns.map((c) => office[c])];
  const names = ["no", "cls", "company", "city", "person", "email", "photo", ...officeColumns];
  if (current) await client.execute({ sql: `UPDATE members SET ${names.map((n) => `${n} = ?`).join(", ")} WHERE id = ?`, args: [...values, id] });
  else await client.execute({ sql: `INSERT INTO members (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")})`, args: values });
  if (current?.photo && current.photo !== photo) await removeUpload(current.photo);

  const from = text("from");
  await logAudit(current ? "Edited member" : "Added member", m.no, from ? `${m.company} (from ${from})` : m.company);
  invalidate(tags.members);
  redirect(`/admin/members?q=${encodeURIComponent(m.no)}`);
}

export async function deleteMember(form: FormData) {
  await requireAdmin("office");
  const current = await find(Number(form.get("id")));
  if (current) {
    await bin("member", current.no, current.company);
    await logAudit("Deleted member", current.no, current.company);
  }
  invalidate(tags.members);
  redirect("/admin/members");
}

/** Rows with an id update that member; rows without one are added. Nothing is deleted, and nothing changes if any row is wrong. */
export async function importMembers(form: FormData) {
  await requireAdmin("office");
  const file = chosen(form.get("csv"));
  if (!file) return { error: "Choose a CSV file." };
  if (file.size > 2 * 1024 * 1024) return { error: "The file is larger than 2 MB." };

  const [head, ...rows] = parseCsv(await file.text());
  const columns = (head ?? []).map((h) => h.toLowerCase());
  const missing = ["membership_no", "class", "company"].filter((c) => !columns.includes(c));
  if (missing.length) return { error: `The first row must name the columns. Missing: ${missing.join(", ")}.` };
  if (!rows.length) return { error: "The file has no member rows." };

  const client = await db();
  const existing = new Map((await client.execute("SELECT id, no FROM members")).rows.map((r) => [Number(r.id), String(r.no).toUpperCase()]));
  // optional columns are changed only when the file has them, so a shorter file never empties anything
  const contact = (["city", "person", "email"] as const).filter((c) => columns.includes(c));
  const extra = officeColumns.filter((c) => columns.includes(c));
  const records: (Fields & { id: number; office: Partial<Office> })[] = [];
  for (const [i, row] of rows.entries()) {
    const get = (c: string) => (row[columns.indexOf(c)] ?? "").slice(0, 200);
    const rawId = get("id");
    const cls = get("class").toLowerCase();
    const record = {
      id: Number(rawId) || 0,
      no: get("membership_no").toUpperCase(),
      cls: cls === "corporate" ? "Corporate" : cls === "associate" ? "Associate" : get("class"),
      company: get("company"),
      city: get("city"),
      person: get("person"),
      email: get("email"),
      office: Object.fromEntries(extra.map((c) => [c, c === "status" ? (memberStatuses.find((s) => s.toLowerCase() === get(c).toLowerCase()) ?? (get(c) || "Active")) : get(c)])) as Partial<Office>,
    };
    const problem = check(record) ?? checkOffice(record.office) ?? (rawId && !existing.has(record.id) ? `there is no member with id ${rawId}` : null);
    if (problem) return { error: `Row ${i + 2}: ${problem}. Nothing was imported.` };
    records.push(record);
  }

  const ids = records.filter((r) => r.id).map((r) => r.id);
  if (new Set(ids).size !== ids.length) return { error: "The same id appears twice. Nothing was imported." };
  const numbers = [...[...existing].filter(([id]) => !ids.includes(id)).map(([, no]) => no), ...records.map((r) => r.no)];
  const repeated = numbers.find((no, i) => numbers.indexOf(no) !== i);
  if (repeated) return { error: `Membership number ${repeated} would belong to two members. Nothing was imported.` };

  const statements: InStatement[] = [
    // park the old numbers first, so members can swap numbers
    ...ids.map((id) => ({ sql: "UPDATE members SET no = 'TMP-' || id WHERE id = ?", args: [id] })),
    ...records.map((r) => {
      const values = [r.no, r.cls, r.company, ...contact.map((c) => (c === "city" ? r.city : r[c] || null)), ...extra.map((c) => r.office[c] ?? "")];
      const names = ["no", "cls", "company", ...contact, ...extra];
      return r.id
        ? { sql: `UPDATE members SET ${names.map((n) => `${n} = ?`).join(", ")} WHERE id = ?`, args: [...values, r.id] }
        : { sql: `INSERT INTO members (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")})`, args: values };
    }),
  ];
  await client.batch(statements, "write");
  await logAudit("Imported members", file.name.slice(0, 80), `${ids.length} updated, ${records.length - ids.length} added`);
  invalidate(tags.members);
  return { message: `Imported: ${ids.length} updated, ${records.length - ids.length} added.` };
}

/** Switches on a member's portal sign-in, or gives a new password. The password is shown once. */
export async function givePortalAccess(form: FormData): Promise<ActionResult> {
  await requireAdmin("office");
  const current = await find(Number(form.get("id")));
  if (!current) return { error: "This member no longer exists." };
  const password = temporaryPassword();
  await setPortalPassword(current.id, password);
  await logAudit("Gave member portal password", current.no, current.company);
  revalidatePath(`/admin/members/${current.id}`);
  return { message: `Membership number: ${current.no} · Password (shown only once): ${password}` };
}

export async function removePortalAccess(form: FormData): Promise<ActionResult> {
  await requireAdmin("office");
  const current = await find(Number(form.get("id")));
  if (!current) return { error: "This member no longer exists." };
  await setPortalPassword(current.id, null);
  await logAudit("Removed member portal access", current.no, current.company);
  revalidatePath(`/admin/members/${current.id}`);
  return { message: "Portal access removed." };
}
