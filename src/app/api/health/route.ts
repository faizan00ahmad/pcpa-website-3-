import { databaseWorks, uploadsWritable } from "@/lib/server/health";

export const dynamic = "force-dynamic";

/** For uptime monitors. Says only whether the website can read its database and write files; nothing else. */
export async function GET() {
  const [database, uploads] = await Promise.all([databaseWorks(), uploadsWritable()]);
  const ok = database && uploads;
  return Response.json({ ok, database, uploads }, { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store" } });
}
