import "server-only";
import { get, put } from "@vercel/blob";

/*
 * The finished application PDF, photograph included, kept in the project's PRIVATE Vercel Blob store so that the
 * QR code opens the same document the applicant was emailed. It is read only through /application/<long random key>.
 * Without a store (BLOB_STORE_ID or BLOB_READ_WRITE_TOKEN) nothing here is used.
 */
export const storeReady = () => Boolean(process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN);

const path = (key: string) => `applications/${key}.pdf`;

export async function storePdf(key: string, pdf: Buffer): Promise<void> {
  await put(path(key), pdf, { access: "private", contentType: "application/pdf", addRandomSuffix: false });
}

export async function storedPdf(key: string): Promise<Buffer | null> {
  if (!storeReady() || !/^[\w-]{24}$/.test(key)) return null;
  try {
    const found = await get(path(key), { access: "private" });
    return found?.stream ? Buffer.from(await new Response(found.stream).arrayBuffer()) : null;
  } catch (error) {
    console.error("stored application not read", error);
    return null;
  }
}
