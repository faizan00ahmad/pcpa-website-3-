import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import QRCode from "qrcode";
import { storeReady } from "./application-store";
import { durableStorage } from "./db";

/*
 * The applicant's own download link and its QR code.
 *
 * With a permanent database the link is short: /application/<secret key of the saved row>.
 * Without one the server may not have the row when the code is scanned, so the link carries the application
 * itself, encrypted with LINK_SECRET (or SESSION_SECRET). Nobody can read or alter it, and nothing is looked up.
 *
 * The website's address comes only from settings (SITE_URL, or Vercel's own production address), never from the
 * visitor's request, so nobody can make an email point somewhere else.
 */
function origin(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.SITE_URL || (vercel ? `https://${vercel}` : "")).replace(/\/+$/, "");
}

/** Never derived from a password: a link could then be used to guess it. */
function secret(): Buffer | null {
  const s = process.env.LINK_SECRET || process.env.SESSION_SECRET;
  return s && s.length >= 32 ? createHash("sha256").update(`pcpa-application|${s}`).digest() : null;
}

/** What a link needs to draw the PDF again. */
export type Sealed = { ref: string; createdAt: string; data: Record<string, string> };

const MAX_LINK = 1800; // a QR code holding more than this is hard for a phone to read

function seal({ ref, createdAt, data }: Sealed, key: Buffer): string {
  // uploaded files are not carried, and long answers are shortened so the code stays readable
  const kept = Object.fromEntries(Object.entries(data).filter(([name, value]) => name !== "attachments" && value).map(([name, value]) => [name, value.slice(0, 300)]));
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const body = Buffer.concat([cipher.update(deflateRawSync(JSON.stringify([ref, createdAt, kept]))), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

export function unseal(token: string): Sealed | null {
  const key = secret();
  if (!key || token.length < 40 || token.length > MAX_LINK || !/^[\w-]+$/.test(token)) return null;
  try {
    const bytes = Buffer.from(token, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12), { authTagLength: 16 });
    decipher.setAuthTag(bytes.subarray(12, 28));
    const [ref, createdAt, data] = JSON.parse(inflateRawSync(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()])).toString());
    return { ref, createdAt, data };
  } catch {
    return null; // altered, or made with another key
  }
}

/** Empty when no link can be made that would work. */
export function applicationLink(s: Sealed & { downloadKey: string }): string {
  // applications, and renewals and updates (their QR code is printed on the office's PDF)
  if (!origin() || !(s.data.pre_ref || s.ref.startsWith("PCPA-REN-"))) return "";
  // a short link when the PDF can be found again: in the database, or saved in the Blob store
  if (durableStorage() || (storeReady() && s.downloadKey)) return s.downloadKey ? `${origin()}/application/${s.downloadKey}` : "";
  const key = secret();
  const link = key ? `${origin()}/application/${seal(s, key)}` : "";
  return link.length <= MAX_LINK ? link : "";
}

export const qrPng = (link: string): Promise<Buffer> => QRCode.toBuffer(link, { width: 480, margin: 2, errorCorrectionLevel: link.length > 150 ? "L" : "M" });
