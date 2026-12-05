import { isAdmin } from "@/lib/server/auth";
import { csvResponse } from "@/lib/server/csv";
import { listSubmissions } from "@/lib/server/submissions";

export async function GET(request: Request) {
  if (!(await isAdmin("office"))) return new Response("Not signed in", { status: 401 });
  const p = new URL(request.url).searchParams;
  const { rows } = await listSubmissions({ kind: p.get("kind") ?? "", status: p.get("status") ?? "", q: p.get("q") ?? "", mail: p.get("mail") ?? "" });
  const fields = Array.from(new Set(rows.flatMap((r) => Object.keys(r.data))));
  const head = ["Reference", "Type", "Status", "Received", ...fields, "Message to sender", "Private notes"];
  const lines = rows.map((r) => [r.ref, r.kind, r.status, r.createdAt, ...fields.map((f) => r.data[f] ?? ""), r.reply, r.notes]);
  return csvResponse([head, ...lines], "pcpa-submissions");
}
