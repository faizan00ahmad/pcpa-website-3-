import { databaseWorks, uploadsWritable } from "@/lib/server/health";
import { retryDueEmails } from "@/lib/server/mail";

export const dynamic = "force-dynamic";

/** For uptime monitors. Says only whether the website can read its database and write files; nothing else. */
export async function GET() {
  const [database, uploads] = await Promise.all([databaseWorks(), uploadsWritable()]);
  // an uptime monitor calling this also keeps failed emails moving
  if (database) void retryDueEmails().catch(() => {});
  const ok = database && uploads;
  return Response.json({ ok, database, uploads }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
