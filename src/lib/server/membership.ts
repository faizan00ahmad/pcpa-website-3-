import "server-only";
import { db } from "./db";

/**
 * Tidies the optional membership number of a submission and, if the member list has it, notes the class and company
 * beside it. A number that is not in the list is kept as typed: it never stops the submission.
 */
export async function matchMembership(data: Record<string, string>, everything = false): Promise<void> {
  let no = (data.membership ?? "").toUpperCase();
  if (/^P(C(P(A-?([CA]-?)?)?)?)?$/.test(no)) no = ""; // only the automatic prefix, no number
  no = no.replace(/^(PCPA-[CA]-)(\d{1,2})$/, (_, prefix: string, digits: string) => prefix + digits.padStart(3, "0"));
  // four digits with a leading zero are the same member: PCPA-C-0094 is PCPA-C-094
  no = no.replace(/^(PCPA-[CA]-)0(\d{3})$/, "$1$2");
  data.membership = no;
  if (!no) return;
  const row = (await (await db()).execute({ sql: "SELECT cls, company, city, person, email, photo FROM members WHERE UPPER(no) = ? ORDER BY id LIMIT 1", args: [no] })).rows[0];
  if (!row) return;
  data.member_class = String(row.cls);
  data.member_company = String(row.company);
  if (!everything) return;
  // a renewal or update also keeps what the directory holds now, to show it as "previous"
  if (row.city && row.city !== "Not listed") data.member_city = String(row.city);
  if (row.person) data.member_person = String(row.person);
  if (row.email) data.member_email = String(row.email);
  if (row.photo) data.member_photo = "Yes";
}
