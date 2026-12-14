import "server-only";
import QRCode from "qrcode";
import { durableStorage } from "./db";

/*
 * The applicant's own download link and its QR code.
 * The website's address comes only from settings (SITE_URL, or Vercel's own production address), never from the
 * visitor's request, so nobody can make an email point somewhere else.
 */
function origin(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return (process.env.SITE_URL || (vercel ? `https://${vercel}` : "")).replace(/\/+$/, "");
}

/** Empty when there is no address set, or the server forgets its database: the link would not work. */
export const applicationLink = (key: string) => (key && origin() && durableStorage() ? `${origin()}/application/${key}` : "");

export const qrPng = (link: string): Promise<Buffer> => QRCode.toBuffer(link, { width: 360, margin: 2, errorCorrectionLevel: "M" });
