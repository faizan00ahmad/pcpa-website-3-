import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { createClient, type Client } from "@libsql/client";
import { initialPlaces } from "@/content/places";
import { seed } from "./seed";

/*
 * SQLite database kept with the website: data/pcpa.db (ignored by Git; it holds member and visitor data).
 * DATABASE_URL (and DATABASE_AUTH_TOKEN) can point at a hosted libSQL / Turso database instead.
 * On Vercel only /tmp is writable and it is wiped regularly, so the database there is for demonstration only.
 */
function url(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.VERCEL) return "file:/tmp/pcpa.db";
  const dir = path.join(process.cwd(), "data");
  mkdirSync(dir, { recursive: true });
  return `file:${path.join(dir, "pcpa.db").replace(/\\/g, "/")}`;
}

const schema = [
  `CREATE TABLE IF NOT EXISTS members (
     id INTEGER PRIMARY KEY, no TEXT NOT NULL UNIQUE, cls TEXT NOT NULL, company TEXT NOT NULL,
     city TEXT NOT NULL DEFAULT '', person TEXT, email TEXT, photo TEXT)`,
  `CREATE TABLE IF NOT EXISTS news (
     slug TEXT PRIMARY KEY, position INTEGER NOT NULL DEFAULT 0, published INTEGER NOT NULL DEFAULT 1, data TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS documents (id TEXT PRIMARY KEY, position INTEGER NOT NULL DEFAULT 0, data TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS submissions (
     id INTEGER PRIMARY KEY, ref TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'Received',
     created_at TEXT NOT NULL, data TEXT NOT NULL)`,
  /* everything that is edited as one block: leadership, committees, meetings, gallery, offices, page text */
  `CREATE TABLE IF NOT EXISTS blocks (key TEXT PRIMARY KEY, data TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS login_attempts (ip TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS hits (bucket TEXT NOT NULL, ip TEXT NOT NULL, at INTEGER NOT NULL)`,
];

/** Columns added after a table was first created: [table, column, definition]. */
const columns: [string, string, string][] = [
  ["submissions", "reply", "TEXT NOT NULL DEFAULT ''"],
  ["submissions", "notes", "TEXT NOT NULL DEFAULT ''"],
  ["submissions", "updated_at", "TEXT"],
  ["submissions", "mail_status", "TEXT NOT NULL DEFAULT ''"],
  ["submissions", "mail_error", "TEXT NOT NULL DEFAULT ''"],
];

async function migrate(client: Client) {
  for (const [table, column, definition] of columns) {
    const existing = await client.execute(`PRAGMA table_info(${table})`);
    if (!existing.rows.some((r) => r.name === column)) await client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

/** One-time: records which pages show each of the documents that came with the website. */
async function addPlaces(client: Client) {
  if ((await client.execute("SELECT 1 FROM meta WHERE key = 'places'")).rows.length) return;
  const rows = (await client.execute("SELECT id, data FROM documents")).rows;
  await client.batch(
    [
      ...rows.map((r) => ({ sql: "UPDATE documents SET data = ? WHERE id = ?", args: [JSON.stringify({ ...JSON.parse(String(r.data)), places: initialPlaces[String(r.id)] ?? [] }), String(r.id)] })),
      { sql: "INSERT OR IGNORE INTO meta (key, value) VALUES ('places', '1')", args: [] },
    ],
    "write",
  );
}

/** False on a server that forgets its files (Vercel without a hosted database). */
export const durableStorage = () => !process.env.VERCEL || Boolean(process.env.DATABASE_URL);

let ready: Promise<Client> | undefined;

async function open(): Promise<Client> {
  const client = createClient({ url: url(), authToken: process.env.DATABASE_AUTH_TOKEN });
  await client.batch(schema, "write");
  await migrate(client);
  await seed(client);
  await addPlaces(client);
  return client;
}

/** The database, created and filled with the website's current content on first use. */
export function db(): Promise<Client> {
  ready ??= open().catch((error) => {
    ready = undefined;
    throw error;
  });
  return ready;
}
