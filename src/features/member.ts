"use server";

/* Public server actions for the forms: company names for suggestions, and one member's directory entry. */
import { toMember } from "@/lib/server/content";
import { db } from "@/lib/server/db";
import { allow } from "@/lib/server/rate";

export async function companyNames(): Promise<string[]> {
  if (!(await allow("names", 60, 3000, 15))) return [];
  const rows = (await (await db()).execute("SELECT DISTINCT company FROM members ORDER BY company")).rows;
  return rows.map((r) => String(r.company));
}

/** Finds a member by membership number or by exact company name (Corporate first if the name is in both classes). */
export async function lookupMember(query: string) {
  if (typeof query !== "string" || !query.trim() || query.length > 120 || !(await allow("member", 90, 3000, 15))) return null;
  const value = query.trim().toUpperCase();
  const row = (await (await db()).execute({ sql: "SELECT * FROM members WHERE UPPER(no) = ? OR UPPER(company) = ? ORDER BY cls DESC, id LIMIT 1", args: [value, value] })).rows[0];
  if (!row) return null;
  const { no, company, cls, city, person, email } = toMember(row);
  return { no, company, cls, city, person, email };
}
