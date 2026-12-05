import "server-only";
import { db } from "./db";

export type Count = { label: string; count: number };

/** Figures for the admin dashboard. */
export async function dashboardStats() {
  const client = await db();
  const counts = async (sql: string): Promise<Count[]> => (await client.execute(sql)).rows.map((r) => ({ label: String(r.label), count: Number(r.count) }));
  const one = async (sql: string) => Number((await client.execute(sql)).rows[0]?.count ?? 0);

  const [classes, cities, kinds, complaintStatus, news, documents, mailProblems] = await Promise.all([
    counts("SELECT cls AS label, COUNT(*) AS count FROM members GROUP BY cls ORDER BY cls DESC"),
    counts("SELECT city AS label, COUNT(*) AS count FROM members GROUP BY city ORDER BY count DESC, city"),
    counts("SELECT kind AS label, COUNT(*) AS count FROM submissions GROUP BY kind"),
    counts("SELECT status AS label, COUNT(*) AS count FROM submissions WHERE kind = 'Complaint' GROUP BY status"),
    one("SELECT COUNT(*) AS count FROM news WHERE published = 1"),
    one("SELECT COUNT(*) AS count FROM documents"),
    one("SELECT COUNT(*) AS count FROM submissions WHERE mail_status IN ('failed', 'off')"),
  ]);
  const members = classes.reduce((n, c) => n + c.count, 0);
  const kind = (label: string) => kinds.find((k) => k.label === label)?.count ?? 0;
  const inactive = Number((await (await db()).execute("SELECT COUNT(*) AS n FROM members WHERE status != 'Active'")).rows[0].n);
  return { inactive, members, classes, cities, complaintStatus, news, documents, mailProblems, kind };
}
