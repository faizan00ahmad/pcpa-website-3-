import "server-only";
import { db } from "./db";

/**
 * Tidies the optional membership number of a submission and, if the member list has it, notes the class and company
 * beside it. A number that is not in the list is kept as typed: it never stops the submission.
 */
export async function matchMembership(data: Record<string, string>): Promise<void> {
  let no = (data.membership ?? "").toUpperCase();
  if (/^P(C(P(A-?([CA]-?)?)?)?)?$/.test(no)) no = ""; // only the automatic prefix, no number
  no = no.replace(/^(PCPA-[CA]-)(\d{1,2})$/, (_, prefix: string, digits: string) => prefix + digits.padStart(3, "0"));
  data.membership = no;
  if (!no) return;
  const row = (await (await db()).execute({ sql: "SELECT cls, company FROM members WHERE UPPER(no) = ? ORDER BY id LIMIT 1", args: [no] })).rows[0];
  if (!row) return;
  data.member_class = String(row.cls);
  data.member_company = String(row.company);
}
