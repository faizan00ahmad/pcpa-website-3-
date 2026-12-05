import { isAdmin } from "@/lib/server/auth";
import { getAllMembers } from "@/lib/server/content";
import { csvResponse } from "@/lib/server/csv";

export async function GET() {
  if (!(await isAdmin("office"))) return new Response("Not signed in", { status: 401 });
  const rows = (await getAllMembers()).map((m) => [String(m.id), m.no, m.cls, m.company, m.city, m.person ?? "", m.email ?? "", m.status, m.joined, m.feeYear, m.paidOn]);
  return csvResponse([["id", "membership_no", "class", "company", "city", "person", "email", "status", "joined", "fee_year", "paid_on"], ...rows], "pcpa-members");
}
