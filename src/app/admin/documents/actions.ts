"use server";

import { logAudit } from "@/lib/server/audit";
import { invalidate, tags } from "@/lib/server/cache";
import { redirect } from "next/navigation";
import { categories, type DocItem } from "@/content/documents";
import { places } from "@/content/places";
import { requireAdmin } from "@/lib/server/auth";
import { getDocuments } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { chosen, removeUpload, saveUpload, UploadError } from "@/lib/server/files";
import { bin, binnedRefs } from "@/lib/server/trash";

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);

export async function saveDocument(form: FormData) {
  await requireAdmin("content");
  const documents = await getDocuments();
  const current = documents.find((d) => d.id === text(form, "id", 20));
  const title = text(form, "title");
  const category = text(form, "category");
  if (!title) return { error: "A title is required." };
  if (!(categories as readonly string[]).includes(category)) return { error: "Choose a category." };

  const upload = chosen(form.get("file"));
  if (!current && !upload) return { error: "Choose the PDF or Word file to upload." };
  let file = current?.file ?? "";
  try {
    if (upload) file = await saveUpload(upload, "docs");
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    throw error;
  }

  const status = text(form, "status", 20);
  // reference numbers are never reused: DL-050, DL-051, …
  const id = current?.id ?? `DL-${String(Math.max(0, ...[...documents.map((d) => d.id), ...(await binnedRefs("document"))].map((x) => Number(x.slice(3)) || 0)) + 1).padStart(3, "0")}`;
  const doc: DocItem = {
    id,
    title,
    file,
    category,
    type: file.endsWith(".docx") ? "DOCX" : "PDF",
    year: text(form, "year", 4),
    date: text(form, "date", 40) || undefined,
    authority: text(form, "authority") || "PCPA Secretariat",
    status: status === "Latest" || status === "Superseded" ? status : undefined,
    featured: form.get("featured") === "on",
    places: places.map((p) => p.key as string).filter((key) => form.getAll("places").includes(key)),
  };

  const client = await db();
  if (current) {
    await client.execute({ sql: "UPDATE documents SET data = ? WHERE id = ?", args: [JSON.stringify(doc), id] });
    if (upload) await removeUpload(current.file);
  } else {
    await client.execute({ sql: "INSERT INTO documents (id, position, data) VALUES (?, (SELECT COALESCE(MIN(position), 0) - 1 FROM documents), ?)", args: [id, JSON.stringify(doc)] });
  }
  await logAudit(current ? "Edited document" : "Added document", id, title);
  invalidate(tags.documents);
  redirect("/admin/documents");
}

export async function deleteDocument(form: FormData) {
  await requireAdmin("content");
  const doc = (await getDocuments()).find((d) => d.id === String(form.get("id")));
  if (doc) {
    await bin("document", doc.id, doc.title);
    await logAudit("Deleted document", doc.id, doc.title);
  }
  invalidate(tags.documents);
  redirect("/admin/documents");
}
