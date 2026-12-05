import { logAudit } from "@/lib/server/audit";
import { currentUser, isAdmin } from "@/lib/server/auth";
import { restoreBackup, RestoreError } from "@/lib/server/restore";

/*
 * Restores a backup ZIP sent as the request body. Owner only. It sits outside /admin so that the middleware
 * there does not hold the whole upload in memory.
 */
export async function POST(request: Request) {
  if (!(await isAdmin("owner"))) return Response.json({ error: "Not allowed. Sign in as the owner." }, { status: 401 });
  // a page on another website cannot add this header without the server's permission
  if (request.headers.get("x-pcpa-restore") !== "yes" || !request.body) return Response.json({ error: "Use the restore form on the System screen." }, { status: 400 });
  const who = (await currentUser())?.email;
  try {
    const message = await restoreBackup(request.body);
    await logAudit("Restored a backup", "", message, who);
    return Response.json({ message });
  } catch (error) {
    if (error instanceof RestoreError) return Response.json({ error: `${error.message} Nothing was changed.` }, { status: 400 });
    console.error("restore failed", error);
    return Response.json({ error: "The backup could not be restored. See the server log." }, { status: 500 });
  }
}
