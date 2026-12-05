import { logAudit } from "@/lib/server/audit";
import { isAdmin } from "@/lib/server/auth";
import { backupStream } from "@/lib/server/backup";

/** Download of the database and all uploaded files. Administrator only. */
export async function GET() {
  if (!(await isAdmin("owner"))) return new Response("Not signed in", { status: 401 });
  try {
    const body = await backupStream();
    await logAudit("Downloaded backup");
    return new Response(body, {
      headers: {
        "Content-Type": "application/zip",
        "Content-Disposition": `attachment; filename="pcpa-backup-${new Date().toISOString().slice(0, 10)}.zip"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("backup failed", error);
    return new Response("The backup could not be made. See the server log.", { status: 500 });
  }
}
