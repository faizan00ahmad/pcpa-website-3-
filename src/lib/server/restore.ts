import "server-only";
import { createWriteStream } from "node:fs";
import { mkdir, mkdtemp, open, readdir, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createClient, type InStatement } from "@libsql/client";
import { unzip, type StoredFile } from "../unzip";
import { backupStream } from "./backup";
import { invalidate, tags } from "./cache";
import { dataDir, db, latestMigration, runMigrations } from "./db";
import { namePattern, uploadsDir } from "./files";

/* Puts the website's data back from a backup ZIP made on the System screen. */

export class RestoreError extends Error {}

/** Replaced completely by the backup's contents. The activity log, rate limits and sign-in attempts are left alone. */
const TABLES = ["members", "news", "documents", "submissions", "blocks", "block_versions", "users", "trash", "meta"];
/** Settings of this server that a backup must not undo: otherwise old sessions or an old password would come back. */
const KEEP = ["session_epoch", "owner_password"];
const KEPT_COPIES = 3;

const UPLOAD = /^uploads\/(images|docs|private)\/([^/]+)$/;

const stream = (body: ReadableStream<Uint8Array>) => Readable.fromWeb(body as Parameters<typeof Readable.fromWeb>[0]);

/** A copy of what is there now, taken before anything is replaced. The newest few are kept in data/backups. */
async function safetyCopy(): Promise<string> {
  const dir = path.join(dataDir(), "backups");
  await mkdir(dir, { recursive: true });
  const name = `before-restore-${new Date().toISOString().replace(/[:.]/g, "-")}.zip`;
  await pipeline(stream(await backupStream()), createWriteStream(path.join(dir, name)));
  const old = (await readdir(dir)).filter((n) => n.startsWith("before-restore-")).sort().reverse().slice(KEPT_COPIES);
  for (const n of old) await rm(path.join(dir, n), { force: true });
  return name;
}

/** Checks the database inside the backup, brings it up to date and returns the statements that copy it over. */
async function statementsFrom(database: string): Promise<{ statements: InStatement[]; summary: string; blocks: string[] }> {
  const source = createClient({ url: `file:${database.replace(/\\/g, "/")}` });
  try {
    const check = await source.execute("PRAGMA integrity_check");
    if (String(check.rows[0]?.[0]) !== "ok") throw new RestoreError("The database in the backup is damaged.");
    const names = new Set((await source.execute("SELECT name FROM sqlite_master WHERE type = 'table'")).rows.map((r) => String(r.name)));
    if (!["members", "submissions", "schema_migrations"].every((t) => names.has(t))) throw new RestoreError("The database in the backup is not this website's database.");
    const newest = Number((await source.execute("SELECT COALESCE(MAX(id), 0) AS n FROM schema_migrations")).rows[0].n);
    if (newest > latestMigration()) throw new RestoreError("The backup was made by a newer version of the website. Update the website first.");
    await runMigrations(source);
    // a table the backup never had (an older backup) keeps what is on the website now
    const replaced = TABLES.filter((t) => names.has(t));

    const live = await db();
    const statements: InStatement[] = [];
    const counts: Record<string, number> = {};
    const blocks = new Set((await live.execute("SELECT key FROM blocks")).rows.map((r) => String(r.key)));
    for (const table of replaced) {
      const known = new Set((await live.execute(`PRAGMA table_info(${table})`)).rows.map((c) => String(c.name)));
      const rows = (await source.execute(`SELECT * FROM ${table}`)).rows;
      const kept = table === "meta" ? ` WHERE key NOT IN (${KEEP.map((k) => `'${k}'`).join(", ")})` : "";
      statements.push({ sql: `DELETE FROM ${table}${kept}`, args: [] });
      for (const row of rows) {
        if (table === "meta" && KEEP.includes(String(row.key))) continue;
        const columns = Object.keys(row).filter((c) => known.has(c));
        statements.push({ sql: `INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, args: columns.map((c) => row[c]) });
      }
      counts[table] = rows.length;
      if (table === "blocks") rows.forEach((r) => blocks.add(String(r.key)));
    }
    return { statements, blocks: [...blocks], summary: `${counts.members} members, ${counts.submissions} submissions, ${counts.news} news, ${counts.documents} documents` };
  } finally {
    source.close();
  }
}

async function putFiles(files: StoredFile[]): Promise<number> {
  let n = 0;
  for (const f of files) {
    const m = UPLOAD.exec(f.name)!;
    const dir = path.join(uploadsDir(), m[1]);
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, m[2]), await f.read());
    n++;
  }
  return n;
}

/** Restores from the uploaded ZIP. Nothing is changed unless the whole file reads correctly. */
export async function restoreBackup(body: ReadableStream<Uint8Array>): Promise<string> {
  if (process.env.DATABASE_URL) throw new RestoreError("A hosted database is in use: restore it with the database provider.");
  const work = await mkdtemp(path.join(tmpdir(), "pcpa-restore-"));
  try {
    const archive = path.join(work, "upload.zip");
    await pipeline(stream(body), createWriteStream(archive));
    if (!(await stat(archive)).size) throw new RestoreError("Choose the backup file first.");
    const handle = await open(archive, "r");
    try {
      const entries = await unzip(handle);
      const database = entries.find((e) => e.name === "pcpa.db");
      if (!database) throw new RestoreError("The ZIP has no pcpa.db: it is not a backup of this website.");
      // only file names this website itself creates are accepted, so nothing can be written elsewhere
      const files = entries.filter((e) => e !== database);
      const stranger = files.find((e) => !namePattern.test(UPLOAD.exec(e.name)?.[2] ?? ""));
      if (stranger) throw new RestoreError(`The ZIP holds a file this website did not make: ${stranger.name.slice(0, 80)}`);
      for (const f of files) await f.read(); // every checksum, before anything is touched
      const copy = path.join(work, "pcpa.db");
      await writeFile(copy, await database.read());
      const { statements, summary, blocks } = await statementsFrom(copy);
      const saved = await safetyCopy();
      const placed = await putFiles(files);
      await (await db()).batch(statements, "write"); // all tables or none
      invalidate(tags.news, tags.documents, tags.members, ...blocks.map(tags.block));
      return `Restored: ${summary}, ${placed} files. What was there before is kept on the server as data/backups/${saved}.`;
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("This is not a backup")) throw new RestoreError(error.message);
    throw error;
  } finally {
    await rm(work, { recursive: true, force: true }).catch(() => {});
  }
}
