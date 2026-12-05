import { attachmentsOf } from "@/features/attachments";
import { requireAdmin } from "@/lib/server/auth";
import { readPrivate, types } from "@/lib/server/files";
import { getSubmission } from "@/lib/server/submissions";

/** A document attached to one submission. Administrator only; always downloaded, never shown inside the site. */
export async function GET(_: Request, { params }: { params: Promise<{ ref: string; name: string }> }) {
  await requireAdmin("office");
  const { ref, name } = await params;
  const found = await getSubmission(ref);
  const item = found && attachmentsOf(found.data).find((a) => a.file === name);
  const bytes = item ? await readPrivate(item.file) : null;
  if (!item || !bytes) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": types[item.file.split(".")[1]] ?? "application/octet-stream",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(item.name)}`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
