import "server-only";
import { unstable_cache } from "next/cache";
import { logAudit } from "./audit";
import { CACHE_SECONDS, invalidate, tags } from "./cache";
import { db } from "./db";

/*
 * Page content edited as one piece (leadership, committees, meetings, gallery, offices, page text) lives in the `blocks` table.
 * Every save keeps the previous content (the last VERSIONS saves), so a wrong edit can be undone.
 */
const VERSIONS = 10;
const MAX_BYTES = 2 * 1024 * 1024;

/** The saved block. `fallback` is used only if the block does not exist yet. */
export function getBlock<T>(key: string, fallback: T): Promise<T> {
  return unstable_cache(
    async () => {
      const row = (await (await db()).execute({ sql: "SELECT data FROM blocks WHERE key = ?", args: [key] })).rows[0];
      return row ? (JSON.parse(String(row.data)) as T) : fallback;
    },
    ["block", key],
    { tags: [tags.block(key)], revalidate: CACHE_SECONDS },
  )();
}

export class BlockError extends Error {}

/**
 * Saves a block. `check` returns an error message for content that must not be saved (wrong shape, missing parts).
 */
export async function saveBlock<T>(key: string, data: T, summary: string, check?: (data: T) => string | null, original?: T) {
  const problem = check?.(data);
  if (problem) throw new BlockError(problem);
  const text = JSON.stringify(data);
  if (text.length > MAX_BYTES) throw new BlockError("The content is too large to save.");

  const client = await db();
  const current = (await client.execute({ sql: "SELECT data FROM blocks WHERE key = ?", args: [key] })).rows[0];
  if (current && String(current.data) === text) return; // nothing changed
  // before the first save the website shows `original`; it is kept as a version so that save can be undone too
  const previous = current ? String(current.data) : original === undefined ? null : JSON.stringify(original);
  await client.batch(
    [
      ...(previous === null ? [] : [{ sql: "INSERT INTO block_versions (key, at, data) VALUES (?, ?, ?)", args: [key, new Date().toISOString(), previous] }]),
      { sql: "INSERT INTO blocks (key, data) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET data = excluded.data", args: [key, text] },
      { sql: "DELETE FROM block_versions WHERE key = ? AND id NOT IN (SELECT id FROM block_versions WHERE key = ? ORDER BY id DESC LIMIT ?)", args: [key, key, VERSIONS] },
    ],
    "write",
  );
  await logAudit("Edited content", key, summary);
  invalidate(tags.block(key));
}

export type BlockVersion = { id: number; at: string };

export async function blockVersions(key: string): Promise<BlockVersion[]> {
  const rows = (await (await db()).execute({ sql: "SELECT id, at FROM block_versions WHERE key = ? ORDER BY id DESC", args: [key] })).rows;
  return rows.map((r) => ({ id: Number(r.id), at: String(r.at) }));
}

/** Puts an earlier version back. The content being replaced is kept as a version too. */
export async function restoreBlock(key: string, versionId: number) {
  const row = (await (await db()).execute({ sql: "SELECT data FROM block_versions WHERE key = ? AND id = ?", args: [key, versionId] })).rows[0];
  if (!row) throw new BlockError("That version no longer exists.");
  await saveBlock(key, JSON.parse(String(row.data)), `Restored an earlier version of ${key}`);
}
