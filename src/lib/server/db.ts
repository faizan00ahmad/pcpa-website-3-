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
/** Folder for the database and uploaded files. Set DATA_DIR to a folder OUTSIDE the app folder on cPanel, so a redeploy never erases it. */
export const dataDir = () => (process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.join(process.cwd(), "data"));

function url(): string {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  if (process.env.VERCEL) return "file:/tmp/pcpa.db";
  const dir = dataDir();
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
  `CREATE INDEX IF NOT EXISTS hits_bucket_at ON hits (bucket, at)`,
  `CREATE INDEX IF NOT EXISTS login_attempts_ip ON login_attempts (ip, at)`,
];

/** Columns added after a table was first created: [table, column, definition]. */
const columns: [string, string, string][] = [
  ["submissions", "reply", "TEXT NOT NULL DEFAULT ''"],
  ["submissions", "notes", "TEXT NOT NULL DEFAULT ''"],
  ["submissions", "updated_at", "TEXT"],
  ["submissions", "mail_status", "TEXT NOT NULL DEFAULT ''"],
  ["submissions", "mail_error", "TEXT NOT NULL DEFAULT ''"],
];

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

/**
 * Numbered steps, run once each, in order, and recorded in schema_migrations. Never edit a step that has shipped:
 * add a new one at the end. Every step is safe to run on a database that already has its changes.
 */
const migrations: { id: number; name: string; run: (client: Client) => Promise<void> }[] = [
  { id: 1, name: "base tables", run: async (c) => void (await c.batch(schema, "write")) },
  {
    id: 2,
    name: "submission columns",
    run: (c) => addColumns(c, columns),
  },
  { id: 3, name: "content from the website files", run: seed },
  { id: 4, name: "document places", run: addPlaces },
  {
    id: 5,
    name: "audit log and block versions",
    run: async (c) =>
      void (await c.batch(
        [
          `CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY, at TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL DEFAULT '')`,
          `CREATE INDEX IF NOT EXISTS audit_at ON audit (id DESC)`,
          `CREATE TABLE IF NOT EXISTS block_versions (id INTEGER PRIMARY KEY, key TEXT NOT NULL, at TEXT NOT NULL, data TEXT NOT NULL)`,
          `CREATE INDEX IF NOT EXISTS block_versions_key ON block_versions (key, id DESC)`,
        ],
        "write",
      )),
  },
  {
    // The copies made in step 3 were never read or edited, and can be older than the files in src/content.
    // Until an editor saves a block, the files are the content; any block with saved versions has been edited and is kept.
    id: 6,
    name: "drop unedited seeded blocks",
    run: async (c) => void (await c.execute("DELETE FROM blocks WHERE key NOT IN (SELECT DISTINCT key FROM block_versions)")),
  },
  {
    id: 7,
    name: "accounts, member status and portal, replies, deleted items",
    run: async (c) => {
      await c.batch(
        [
          `CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL UNIQUE, name TEXT NOT NULL, role TEXT NOT NULL, hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1)`,
          /* what was deleted from News, Documents and Members, so it can be brought back */
          `CREATE TABLE IF NOT EXISTS trash (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, ref TEXT NOT NULL, title TEXT NOT NULL, data TEXT NOT NULL, at TEXT NOT NULL)`,
        ],
        "write",
      );
      const added: [string, string, string][] = [
        ["audit", "who", "TEXT NOT NULL DEFAULT ''"],
        ["members", "status", "TEXT NOT NULL DEFAULT 'Active'"],
        ["members", "joined", "TEXT NOT NULL DEFAULT ''"],
        ["members", "fee_year", "TEXT NOT NULL DEFAULT ''"],
        ["members", "paid_on", "TEXT NOT NULL DEFAULT ''"],
        ["members", "portal_hash", "TEXT NOT NULL DEFAULT ''"],
        ["submissions", "mail_attempts", "INTEGER NOT NULL DEFAULT 0"],
        ["submissions", "mail_tried_at", "TEXT NOT NULL DEFAULT ''"],
        ["submissions", "replied_at", "TEXT NOT NULL DEFAULT ''"],
        ["submissions", "reply_error", "TEXT NOT NULL DEFAULT ''"],
      ];
      await addColumns(c, added);
    },
  },
  { id: 8, name: "application download link", run: (c) => addColumns(c, [["submissions", "download_key", "TEXT NOT NULL DEFAULT ''"]]) },
];

/** Adds the columns a table does not have yet. */
async function addColumns(c: Client, list: [string, string, string][]) {
  for (const [table, column, definition] of list) {
    const existing = await c.execute(`PRAGMA table_info(${table})`);
    if (!existing.rows.some((r) => r.name === column)) await c.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

/** The newest step this version of the website knows. */
export const latestMigration = () => migrations[migrations.length - 1].id;

export async function runMigrations(client: Client) {
  await client.execute("CREATE TABLE IF NOT EXISTS schema_migrations (id INTEGER PRIMARY KEY, name TEXT NOT NULL, at TEXT NOT NULL)");
  const done = new Set((await client.execute("SELECT id FROM schema_migrations")).rows.map((r) => Number(r.id)));
  for (const m of migrations) {
    if (done.has(m.id)) continue;
    await m.run(client);
    await client.execute({ sql: "INSERT OR IGNORE INTO schema_migrations (id, name, at) VALUES (?, ?, ?)", args: [m.id, m.name, new Date().toISOString()] });
  }
}

/** False on a server that forgets its files (Vercel without a hosted database). */
export const durableStorage = () => !process.env.VERCEL || Boolean(process.env.DATABASE_URL);

let ready: Promise<Client> | undefined;

async function open(): Promise<Client> {
  const target = url();
  const client = createClient({ url: target, authToken: process.env.DATABASE_AUTH_TOKEN });
  if (target.startsWith("file:")) {
    // several server processes may share the file: wait for a lock instead of failing, and let readers work during a write
    await client.execute("PRAGMA busy_timeout = 5000");
    await client.execute("PRAGMA journal_mode = WAL");
  }
  await runMigrations(client);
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
