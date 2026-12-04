import "server-only";
import { mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { zip, type ZipEntry } from "../zip";
import { db } from "./db";
import { uploadsDir } from "./files";

async function walk(dir: string, prefix: string): Promise<ZipEntry[]> {
  const out: ZipEntry[] = [];
  for (const item of await readdir(dir, { withFileTypes: true }).catch(() => [])) {
    const full = path.join(dir, item.name);
    if (item.isDirectory()) out.push(...(await walk(full, `${prefix}${item.name}/`)));
    else if (item.isFile()) out.push({ name: `${prefix}${item.name}`, read: () => readFile(full) });
  }
  return out;
}

/**
 * The whole of the website's data as a ZIP: a consistent copy of the database (pcpa.db) and every uploaded file
 * (uploads/...). Unpacking it into the data folder restores the website.
 */
export async function backupStream(): Promise<ReadableStream<Uint8Array>> {
  if (process.env.DATABASE_URL) throw new Error("A hosted database is in use: take its backup from the database provider.");
  const dir = await mkdtemp(path.join(tmpdir(), "pcpa-backup-"));
  const copy = path.join(dir, "pcpa.db");
  const clean = () => rm(dir, { recursive: true, force: true }).catch(() => {});
  try {
    // a snapshot that is complete even while the website is writing
    await (await db()).execute(`VACUUM INTO '${copy.replace(/\\/g, "/").replace(/'/g, "''")}'`);
    await stat(copy);
  } catch (error) {
    await clean();
    throw error;
  }
  const parts = zip([{ name: "pcpa.db", read: () => readFile(copy) }, ...(await walk(uploadsDir(), "uploads/"))]);
  return new ReadableStream({
    async pull(controller) {
      try {
        const { value, done } = await parts.next();
        if (done) {
          await clean();
          controller.close();
        } else controller.enqueue(new Uint8Array(value));
      } catch (error) {
        await clean();
        controller.error(error);
      }
    },
    cancel: clean,
  });
}
