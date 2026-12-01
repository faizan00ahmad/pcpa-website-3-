import "server-only";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/*
 * Files uploaded in the admin panel are kept in data/uploads (ignored by Git) and served from /media/...
 * On Vercel only /tmp is writable, so uploads there are temporary.
 */
export const uploadsDir = () => (process.env.VERCEL ? "/tmp/pcpa-uploads" : path.join(process.cwd(), "data", "uploads"));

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

/** The real type of the file, judged by its first bytes rather than by its name. */
function detect(bytes: Buffer, name: string): string | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (bytes.toString("ascii", 0, 4) === "%PDF") return "pdf";
  if (bytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) && name.toLowerCase().endsWith(".docx")) return "docx";
  return null;
}

/** A file chosen in a form field, or null when the field was left empty. */
export const chosen = (value: FormDataEntryValue | null): File | null => (value instanceof File && value.size > 0 ? value : null);

export class UploadError extends Error {}

export async function saveUpload(file: File, folder: Folder): Promise<string> {
  const limit = folder === "images" ? 5 : 20;
  if (file.size > limit * 1024 * 1024) throw new UploadError(`The file is larger than ${limit} MB.`);
  const bytes = Buffer.from(await file.arrayBuffer());
  const ext = detect(bytes, file.name);
  const allowed = folder === "images" ? ["jpg", "png", "webp"] : ["pdf", "docx"];
  if (!ext || !allowed.includes(ext)) throw new UploadError(folder === "images" ? "Choose a JPG, PNG or WebP picture." : "Choose a PDF or Word (.docx) file.");
  const name = `${randomBytes(12).toString("hex")}.${ext}`;
  await mkdir(path.join(uploadsDir(), folder), { recursive: true });
  await writeFile(path.join(uploadsDir(), folder, name), bytes);
  return `/media/${folder}/${name}`;
}

/** Deletes an uploaded file. Files that came with the website (outside /media) are left alone. */
export async function removeUpload(url: string | null | undefined) {
  const m = /^\/media\/(images|docs)\/([^/]+)$/.exec(url ?? "");
  if (!m || !namePattern.test(m[2])) return;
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

export async function readPrivate(name: string): Promise<Buffer | null> {
  if (!namePattern.test(name)) return null;
  return readFile(path.join(privateDir(), name)).catch(() => null);
}

export async function removePrivate(name: string) {
  if (namePattern.test(name)) await unlink(path.join(privateDir(), name)).catch(() => {});
}
