/* What a membership application or renewal request says about a member, to prefill the member form. */

export type MemberDraft = { no?: string; cls?: "Corporate" | "Associate"; company?: string; city?: string; person?: string; email?: string };

export function memberFrom(data: Record<string, string>): MemberDraft {
  const pick = (...names: string[]) => names.map((n) => data[n]?.trim()).find(Boolean);
  const cls = /corporate/i.test(data.membership_class ?? "") ? "Corporate" : /associate/i.test(data.membership_class ?? "") ? "Associate" : undefined;
  const draft: MemberDraft = {
    no: pick("membership")?.toUpperCase(),
    cls,
    // an update request carries the new details beside the old ones
    company: pick("new_company", "company"),
    city: pick("city"),
    person: pick("new_person", "person"),
    email: pick("new_email", "email"),
  };
  return Object.fromEntries(Object.entries(draft).filter(([, v]) => v)) as MemberDraft;
}
