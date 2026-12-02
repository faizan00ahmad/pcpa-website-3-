import "server-only";
import { attachmentsOf } from "@/features/attachments";
import { db } from "./db";
import { privateFiles, removePrivate } from "./files";

const DAY = 24 * 3600 * 1000;

/**
 * Deletes visitor files that no submission refers to (left behind by an interrupted upload).
 * Runs at most once a day, when the admin dashboard is opened; files younger than an hour are never touched.
 */
export async function cleanOrphans(): Promise<number> {
  const client = await db();
  const last = (await client.execute("SELECT value FROM meta WHERE key = 'orphans_checked'")).rows[0];
  if (last && Date.now() - Number(last.value) < DAY) return 0;
  await client.execute({ sql: "INSERT INTO meta (key, value) VALUES ('orphans_checked', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", args: [String(Date.now())] });

  const used = new Set<string>();
  for (const r of (await client.execute("SELECT data FROM submissions WHERE data LIKE '%attachments%'")).rows) {
    for (const a of attachmentsOf(JSON.parse(String(r.data)))) used.add(a.file);
  }
  let removed = 0;
  for (const f of await privateFiles()) {
    if (!used.has(f.name) && Date.now() - f.at > 3600 * 1000) {
      await removePrivate(f.name);
      removed++;
    }
  }
  return removed;
}
