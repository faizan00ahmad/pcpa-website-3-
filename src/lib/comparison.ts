/*
 * Renew / Update: what each ticked detail was before, and what it is to become.
 * "Previous" comes from the Member Directory where it holds that detail; otherwise it is what the member stated.
 */
export type Change = { label: string; previous: string; next: string };

export type ChangeItem = { name: string; label: string; kind?: string; fileName?: string };

/** The details the directory holds (saved on the request by the server, never taken from the browser). */
const inDirectory: Record<string, string> = { up_status: "member_class", up_company: "member_company", up_rep_name: "member_person", up_company_email: "member_email" };

const stated = (text: string) => `${text} (as stated by member)`;

export function changesOf(data: Record<string, string>, items: ChangeItem[], files: string[]): Change[] {
  const changes: Change[] = [];
  for (const item of items) {
    if (item.kind === "logo" || item.kind === "photo") {
      const file = files.find((name) => name.startsWith(`${item.fileName}.`));
      if (!file) continue;
      const onFile = item.name === "up_rep_picture" && Boolean(data.member_photo);
      changes.push({ label: item.label, previous: onFile ? "Photograph on file in the directory" : "Not held in the directory", next: `New picture attached (${file})` });
      continue;
    }
    const answer = /^Existing: ([\s\S]*?) \| Change To: ([\s\S]*)$/.exec(data[item.name] ?? "");
    if (!answer) continue;
    const [, existing, next] = answer;
    const known = data[inDirectory[item.name]];
    const unavailable = existing === "Not available / N/A";
    let previous = unavailable ? "Not available" : stated(existing);
    if (known) previous = unavailable || existing.trim().toLowerCase() === known.trim().toLowerCase() ? known : `${known} (member stated: ${existing})`;
    changes.push({ label: item.label, previous, next });
  }
  return changes;
}

/** A membership number as typed on Renew / Update: the class prefix and 1 to 4 digits. */
export const memberNoPattern = /^PCPA-([CA])-(\d{3,4})$/;

/** The number of a renewal carries the member's own number: PCPA-C-094 renews as PCPA-R-C-094 (then -2, -3 if renewed again). */
export function renewalNo(membership: string, time = 1): string {
  const [, cls, digits] = memberNoPattern.exec(membership) ?? [];
  if (!cls) return "";
  return `PCPA-R-${cls}-${digits}${time > 1 ? `-${time}` : ""}`;
}

/** Updates are numbered in order: PCPA-UPDATE-0001, PCPA-UPDATE-0002, ... */
export const updateNo = (serial: number) => `PCPA-UPDATE-${String(serial).padStart(4, "0")}`;
