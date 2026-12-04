const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-10-03" to "3 Oct 2026" (fixed month names, so the text never depends on the server's locale). */
export function showDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m || Number.isNaN(Date.parse(iso))) return "";
  return `${Number(m[3])} ${months[Number(m[2]) - 1]} ${m[1]}`;
}

/** "3 Oct 2026" back to "2026-10-03" for a date field; "" when the text is not a date. */
export function isoOf(shown: string): string {
  const m = /^(\d{1,2}) ([A-Za-z]{3}) (\d{4})$/.exec(shown.trim());
  const month = m ? months.findIndex((x) => x.toLowerCase() === m[2].toLowerCase()) : -1;
  if (!m || month < 0) return "";
  return `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

/** "2026-28" from {from: 2026, to: 2028}. */
export const termLabel = (t: { from: number; to: number }) => `${t.from}-${String(t.to).slice(-2)}`;

/** The "Join online" link is shown up to and including the day of the meeting (Pakistan time). */
export function withoutPastLinks<T extends { date: string; online?: string }>(meetings: T[], now = new Date()): T[] {
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" });
  return meetings.map((m) => (m.online && isoOf(m.date) && isoOf(m.date) < today ? { ...m, online: undefined } : m));
}
