import "server-only";
import type { InValue } from "@libsql/client";
import { can, type Area, type Role } from "../roles";
import { invalidate, tags } from "./cache";
import { db } from "./db";
import { removeUpload } from "./files";

/* Deleted news, documents and members. They are kept, with their files, until somebody removes them for good. */

export type TrashKind = "news" | "document" | "member";
const info: Record<TrashKind, { table: string; key: string; tag: string; area: Area; label: string }> = {
  news: { table: "news", key: "slug", tag: tags.news, area: "content", label: "News" },
  document: { table: "documents", key: "id", tag: tags.documents, area: "content", label: "Document" },
  member: { table: "members", key: "no", tag: tags.members, area: "office", label: "Member" },
};

export type Deleted = { id: number; kind: TrashKind; ref: string; title: string; at: string; label: string };

/** Moves one row to the bin. */
export async function bin(kind: TrashKind, ref: string, title: string) {
  const client = await db();
  const { table, key } = info[kind];
  const row = (await client.execute({ sql: `SELECT * FROM ${table} WHERE ${key} = ?`, args: [ref] })).rows[0];
  if (!row) return;
  await client.batch(
    [
      { sql: "INSERT INTO trash (kind, ref, title, data, at) VALUES (?, ?, ?, ?, ?)", args: [kind, ref, title, JSON.stringify({ ...row }), new Date().toISOString()] },
      { sql: `DELETE FROM ${table} WHERE ${key} = ?`, args: [ref] },
    ],
    "write",
  );
}

/** References of deleted items of one kind, so a new item never takes one of them. */
export async function binnedRefs(kind: TrashKind): Promise<string[]> {
  return (await (await db()).execute({ sql: "SELECT ref FROM trash WHERE kind = ?", args: [kind] })).rows.map((r) => String(r.ref));
}

export async function listTrash(role: Role): Promise<Deleted[]> {
  const rows = (await (await db()).execute("SELECT id, kind, ref, title, at FROM trash ORDER BY id DESC")).rows;
  return rows
    .map((r) => ({ id: Number(r.id), kind: String(r.kind) as TrashKind, ref: String(r.ref), title: String(r.title), at: String(r.at), label: info[String(r.kind) as TrashKind]?.label ?? String(r.kind) }))
    .filter((d) => info[d.kind] && can(role, info[d.kind].area));
}

async function entry(id: number, role: Role) {
  const r = (await (await db()).execute({ sql: "SELECT * FROM trash WHERE id = ?", args: [id] })).rows[0];
  if (!r) return null;
  const kind = String(r.kind) as TrashKind;
  if (!info[kind] || !can(role, info[kind].area)) return null;
  return { id, kind, ref: String(r.ref), title: String(r.title), row: JSON.parse(String(r.data)) as Record<string, InValue> };
}

/** Puts an item back. Returns why it cannot be, or the item. */
export async function restoreDeleted(id: number, role: Role): Promise<{ error: string } | { ref: string; title: string }> {
  const item = await entry(id, role);
  if (!item) return { error: "This item is no longer in the list." };
  const client = await db();
  const { table, key, tag } = info[item.kind];
  if ((await client.execute({ sql: `SELECT 1 FROM ${table} WHERE ${key} = ?`, args: [item.ref] })).rows.length)
    return { error: `Something else now uses ${item.ref}. Change or delete it first, then restore.` };
  const row = { ...item.row };
  // a member's internal number may have been taken meanwhile
  if (item.kind === "member" && (await client.execute({ sql: "SELECT 1 FROM members WHERE id = ?", args: [row.id] })).rows.length) delete row.id;
  const columns = new Set((await client.execute(`PRAGMA table_info(${table})`)).rows.map((c) => String(c.name)));
  const names = Object.keys(row).filter((n) => columns.has(n));
  await client.batch(
    [
      { sql: `INSERT INTO ${table} (${names.join(", ")}) VALUES (${names.map(() => "?").join(", ")})`, args: names.map((n) => row[n]) },
      { sql: "DELETE FROM trash WHERE id = ?", args: [id] },
    ],
    "write",
  );
  invalidate(tag);
  return { ref: item.ref, title: item.title };
}

/** Removes an item for good, with the files only it used. */
export async function purgeDeleted(id: number, role: Role): Promise<{ ref: string; title: string } | null> {
  const item = await entry(id, role);
  if (!item) return null;
  await (await db()).execute({ sql: "DELETE FROM trash WHERE id = ?", args: [id] });
  const files = JSON.stringify(item.row).match(/\/media\/(?:images|docs)\/[a-f0-9]{24}\.[a-z]+/g) ?? [];
  for (const url of new Set(files)) await removeUpload(url);
  return { ref: item.ref, title: item.title };
}
