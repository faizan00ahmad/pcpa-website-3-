/** What the member directory said about the membership number typed on a complaint, suggestion, renewal or update (added by the server). */
const matched: [string, string][] = [
  ["member_class", "Membership Class"],
  ["member_company", "Member Company"],
  ["member_city", "Member City"],
  ["member_person", "Member Authorized Person"],
  ["member_email", "Member Email"],
  ["member_photo", "Photograph in Directory"],
];

export const matchedMember = (data: Record<string, string>): [string, string][] => matched.filter(([key]) => data[key]).map(([key, label]) => [label, data[key]]);

/**
 * Saved details that the form no longer asks for (a field that was renamed or removed after the submission was made).
 * They are still shown, so changing a form never hides what a visitor already sent.
 */
export function extraDetails(data: Record<string, string>, fields: { name: string }[]): [string, string][] {
  const known = new Set([...fields.map((f) => f.name), ...matched.map(([key]) => key)]);
  return Object.entries(data)
    .filter(([key, value]) => value && !known.has(key) && key !== "attachments" && key !== "contact" && key !== "pre_ref")
    .map(([key, value]) => [key.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), value]);
}
