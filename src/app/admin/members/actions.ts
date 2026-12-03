"use server";

import type { InStatement } from "@libsql/client";
import { logAudit } from "@/lib/server/audit";
import { invalidate, tags } from "@/lib/server/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { toMember } from "@/lib/server/content";
import { parseCsv } from "@/lib/server/csv";
import { db } from "@/lib/server/db";
import { chosen, removeUpload, saveUpload, UploadError } from "@/lib/server/files";

type Fields = { no: string; cls: string; company: string; city: string; person: string; email: string };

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
  await requireAdmin();
  const text = (name: string) => String(form.get(name) ?? "").trim().slice(0, 200);
  const m: Fields = { no: text("no").toUpperCase(), cls: text("cls"), company: text("company"), city: text("city"), person: text("person"), email: text("email") };
  const problem = check(m);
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

  const values = [m.no, m.cls, m.company, m.city, m.person || null, m.email || null, photo];
  if (current) await client.execute({ sql: "UPDATE members SET no = ?, cls = ?, company = ?, city = ?, person = ?, email = ?, photo = ? WHERE id = ?", args: [...values, id] });
  else await client.execute({ sql: "INSERT INTO members (no, cls, company, city, person, email, photo) VALUES (?, ?, ?, ?, ?, ?, ?)", args: values });
  if (current?.photo && current.photo !== photo) await removeUpload(current.photo);

  await logAudit(current ? "Edited member" : "Added member", m.no, m.company);
  invalidate(tags.members);
  redirect(`/admin/members?q=${encodeURIComponent(m.no)}`);
}

export async function deleteMember(form: FormData) {
  await requireAdmin();
  const current = await find(Number(form.get("id")));
  if (current) {
    await (await db()).execute({ sql: "DELETE FROM members WHERE id = ?", args: [current.id] });
    await removeUpload(current.photo);
    await logAudit("Deleted member", current.no, current.company);
  }
  invalidate(tags.members);
  redirect("/admin/members");
}

/** Rows with an id update that member; rows without one are added. Nothing is deleted, and nothing changes if any row is wrong. */
export async function importMembers(form: FormData) {
  await requireAdmin();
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
  const records: (Fields & { id: number })[] = [];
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
    };
    const problem = check(record) ?? (rawId && !existing.has(record.id) ? `there is no member with id ${rawId}` : null);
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
      const values = [r.no, r.cls, r.company, r.city, r.person || null, r.email || null];
      return r.id
        ? { sql: "UPDATE members SET no = ?, cls = ?, company = ?, city = ?, person = ?, email = ? WHERE id = ?", args: [...values, r.id] }
        : { sql: "INSERT INTO members (no, cls, company, city, person, email) VALUES (?, ?, ?, ?, ?, ?)", args: values };
    }),
  ];
  await client.batch(statements, "write");
  await logAudit("Imported members", file.name.slice(0, 80), `${ids.length} updated, ${records.length - ids.length} added`);
  invalidate(tags.members);
  return { message: `Imported: ${ids.length} updated, ${records.length - ids.length} added.` };
}
