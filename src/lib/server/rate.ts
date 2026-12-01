import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

/** True when this visitor (or all visitors together) may do the action again; also records the attempt. */
export async function allow(bucket: string, perIp: number, total: number, minutes: number): Promise<boolean> {
  const client = await db();
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
  const now = Date.now();
  await client.execute({ sql: "DELETE FROM hits WHERE bucket = ? AND at < ?", args: [bucket, now - minutes * 60_000] });
  const row = (await client.execute({ sql: "SELECT COUNT(*) AS total, COALESCE(SUM(ip = ?), 0) AS mine FROM hits WHERE bucket = ?", args: [ip, bucket] })).rows[0];
  if (Number(row.mine) >= perIp || Number(row.total) >= total) return false;
  await client.execute({ sql: "INSERT INTO hits (bucket, ip, at) VALUES (?, ?, ?)", args: [bucket, ip, now] });
  return true;
}
