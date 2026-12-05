/**
 * The email addresses and phone numbers written in a piece of text. Phone numbers are cut to their last 10 digits,
 * so 0300… and +92 300… are the same number.
 */
function contactsIn(text: string) {
  const words = text.toLowerCase().split(/[\s,;/|]+/);
  const phones = (text.match(/\d[\d\s()-]{7,}\d/g) ?? []).map((p) => p.replace(/\D/g, "")).filter((p) => p.length >= 10);
  return [...words.filter((w) => w.includes("@")), ...phones.map((p) => p.slice(-10))];
}

/** Whether `typed` holds an email address or phone number that was given with the submission. */
export function contactMatches(data: Record<string, string>, typed: string) {
  const given = new Set(contactsIn([data.email, data.mobile, data.ceo_whatsapp, data.contact].filter(Boolean).join(" , ")));
  // At most two (an email and a mobile), so one request cannot try a whole list of guesses.
  return contactsIn(typed.slice(0, 200)).slice(0, 2).some((c) => given.has(c));
}

const oneAddress = /^[^\s@<>()?&,;:"/|]+@[^\s@<>()?&,;:"/|]+\.[a-z]{2,}$/i;

/** The single email address a visitor gave, or "" when there is none that is safe to write to. */
export function senderEmail(data: Record<string, string>): string {
  const typed = (data.email ?? "").trim();
  if (oneAddress.test(typed)) return typed;
  return (data.contact ?? "").split(/[\s,;/|]+/).find((w) => oneAddress.test(w)) ?? "";
}
