import { isAdmin } from "@/lib/server/auth";
import { getMembers } from "@/lib/server/content";
import { csvResponse } from "@/lib/server/csv";

export async function GET() {
  if (!(await isAdmin())) return new Response("Not signed in", { status: 401 });
  const rows = (await getMembers()).map((m) => [String(m.id), m.no, m.cls, m.company, m.city, m.person ?? "", m.email ?? ""]);
  return csvResponse([["id", "membership_no", "class", "company", "city", "person", "email"], ...rows], "pcpa-members");
}
