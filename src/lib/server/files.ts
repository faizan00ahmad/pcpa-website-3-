import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readdir, readFile, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { detect } from "../filetype";
import { db } from "./db";
import { processImage } from "./image";

/*
 * Files uploaded in the admin panel are kept in data/uploads (ignored by Git) and served from /media/...
 * On Vercel only /tmp is writable, so uploads there are temporary.
 */
export const uploadsDir = () => (process.env.VERCEL ? "/tmp/pcpa-uploads" : path.join(process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(process.cwd(), "data"), "uploads"));

export const folders = ["images", "docs"] as const;
export type Folder = (typeof folders)[number];

export const types: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export const namePattern = /^[a-f0-9]{24}\.(jpg|png|webp|pdf|docx)$/;

/** A file chosen in a form field, or null when the field was left empty. */
export const chosen = (value: FormDataEntryValue | null): File | null => (value instanceof File && value.size > 0 ? value : null);

export class UploadError extends Error {}

export async function saveUpload(file: File, folder: Folder): Promise<string> {
  return (await storeUpload(file, folder)).url;
}

/** Like saveUpload, but also says how large a picture came out. */
export async function storeUpload(file: File, folder: Folder): Promise<{ url: string; w?: number; h?: number }> {
  const limit = folder === "images" ? 5 : 20;
  if (file.size > limit * 1024 * 1024) throw new UploadError(`The file is larger than ${limit} MB.`);
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = detect(bytes, file.name);
  const allowed = folder === "images" ? ["jpg", "png", "webp"] : ["pdf", "docx"];
  if (!ext || !allowed.includes(ext)) throw new UploadError(folder === "images" ? "Choose a JPG, PNG or WebP picture." : "Choose a PDF or Word (.docx) file.");
  const picture = folder === "images" ? await processImage(bytes, ext as "jpg" | "png" | "webp") : null;
  if (folder === "images" && !picture) throw new UploadError("The picture is damaged and could not be read. Save it again and retry.");
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await mkdir(path.join(uploadsDir(), folder), { recursive: true });
  await writeFile(path.join(uploadsDir(), folder, name), picture?.bytes ?? bytes);
  return { url: `/media/${folder}/${name}`, w: picture?.w, h: picture?.h };
}

/** Whether any saved content, including earlier versions that can be restored, still points to a file. */
async function inUse(url: string): Promise<boolean> {
  const sql = ["SELECT 1 FROM blocks WHERE instr(data, ?1)", "SELECT 1 FROM block_versions WHERE instr(data, ?1)", "SELECT 1 FROM documents WHERE instr(data, ?1)", "SELECT 1 FROM news WHERE instr(data, ?1)", "SELECT 1 FROM members WHERE photo = ?1", "SELECT 1 FROM trash WHERE instr(data, ?1)"].join(" UNION ALL ");
  return (await (await db()).execute({ sql: `${sql} LIMIT 1`, args: [url] })).rows.length > 0;
}

/** Deletes an uploaded file. Files that came with the website (outside /media) are left alone. */
export async function removeUpload(url: string | null | undefined) {
  const m = /^\/media\/(images|docs)\/([^/]+)$/.exec(url ?? "");
  if (!m || !namePattern.test(m[2]) || (await inUse(m[0]))) return;
  await unlink(path.join(uploadsDir(), m[1], m[2])).catch(() => {});
}

/*
 * Documents attached by website visitors. They are kept apart from the public uploads: /media never serves this folder,
 * only the signed-in administrator can download them.
 */
const privateDir = () => path.join(uploadsDir(), "private");

export async function readableType(file: File): Promise<string> {
  const ext = detect(Buffer.from(await file.arrayBuffer()), file.name);
  if (!ext) throw new UploadError(`"${file.name}" is not a PDF, Word (.docx), JPG, PNG or WebP file.`);
  return ext;
}

export async function savePrivate(file: File): Promise<string> {
  const ext = await readableType(file);
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await mkdir(privateDir(), { recursive: true });
  await writeFile(path.join(privateDir(), name), Buffer.from(await file.arrayBuffer()));
  return name;
}

/** All files in the private folder with their sizes. */
export async function privateFiles(): Promise<{ name: string; size: number; at: number }[]> {
  const names = await readdir(privateDir()).catch(() => [] as string[]);
  const out: { name: string; size: number; at: number }[] = [];
  for (const name of names) {
    const info = await stat(path.join(privateDir(), name)).catch(() => null);
    if (info?.isFile()) out.push({ name, size: info.size, at: info.mtimeMs });
  }
  return out;
}

/** Whether visitors may still attach files. The limit protects the server's disk (PRIVATE_QUOTA_MB, default 2048). */
export async function privateSpaceLeft(extra: number): Promise<boolean> {
  const limit = (Number(process.env.PRIVATE_QUOTA_MB) || 2048) * 1024 * 1024;
  const used = (await privateFiles()).reduce((n, f) => n + f.size, 0);
  return used + extra <= limit;
}

export async function readPrivate(name: string): Promise<Buffer | null> {
  if (!namePattern.test(name)) return null;
  return readFile(path.join(privateDir(), name)).catch(() => null);
}

export async function removePrivate(name: string) {
  if (namePattern.test(name)) await unlink(path.join(privateDir(), name)).catch(() => {});
}
