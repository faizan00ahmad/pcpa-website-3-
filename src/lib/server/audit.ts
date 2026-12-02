import "server-only";
import { db } from "./db";

/*
 * A record of what the administrator changed: who-did-what-when for news, documents, members, submissions and page content.
 * Never throws: a failed log line must not undo a change that was saved.
 */
export async function logAudit(action: string, target = "", summary = "") {
  try {
    await (await db()).execute({ sql: "INSERT INTO audit (at, action, target, summary) VALUES (?, ?, ?, ?)", args: [new Date().toISOString(), action.slice(0, 60), target.slice(0, 120), summary.slice(0, 300)] });
    // keep the newest 5000 lines
    await (await db()).execute("DELETE FROM audit WHERE id <= (SELECT COALESCE(MAX(id), 0) - 5000 FROM audit)");
  } catch (error) {
    console.error("audit log failed", error);
  }
}

export type AuditLine = { id: number; at: string; action: string; target: string; summary: string };

export async function recentAudit(limit = 100): Promise<AuditLine[]> {
  const rows = (await (await db()).execute({ sql: "SELECT * FROM audit ORDER BY id DESC LIMIT ?", args: [limit] })).rows;
  return rows.map((r) => ({ id: Number(r.id), at: String(r.at), action: String(r.action), target: String(r.target), summary: String(r.summary) }));
}
