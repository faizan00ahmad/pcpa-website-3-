import { officialEmails, offices, site, socialLinks } from "@/content/site";

/** Contact details of the Association that the administrator can change. */
export type OfficeContact = { name: string; role: string; phone: string; photo?: string };
export type Office = { name: string; area: string; address: string; phone: string; mobile?: string; email: string; geo: { lat: number; lon: number }; contacts: OfficeContact[] };
export type OfficeKey = "multan" | "lahore";
export const officeKeys: OfficeKey[] = ["multan", "lahore"];
export type Mailbox = { role: string; name: string; email: string };
export type SocialName = "Facebook" | "Instagram";
export const socialNames: SocialName[] = ["Facebook", "Instagram"];

export type Settings = {
  email: string;
  phone: string;
  mobile: string;
  tagline: string;
  copyright: string;
  offices: Record<OfficeKey, Office>;
  mailboxes: Mailbox[];
  socials: Record<SocialName, string>;
};

/** What the website shows until an administrator saves the Settings screen (from src/content/site.ts). */
export const defaultSettings: Settings = {
  email: site.email,
  phone: site.phone,
  mobile: site.mobile,
  tagline: site.tagline,
  copyright: site.copyright,
  offices,
  mailboxes: officialEmails.filter((m) => m.email !== site.email),
  socials: {
    Facebook: socialLinks.find((s) => s.name === "Facebook")?.href ?? "",
    Instagram: socialLinks.find((s) => s.name === "Instagram")?.href ?? "",
  },
};

/** Link that dials a number written with spaces, dashes or brackets. */
export const tel = (n: string) => `tel:${n.replace(/[^0-9+]/g, "")}`;

const phoneOk = (v: string) => /^[0-9+() -]{7,20}$/.test(v);
const emailOk = (v: string) => /^[^\s@<>()?&,;:"]+@[^\s@<>()?&,;:"]+\.[a-z]{2,}$/i.test(v);

/** Why these settings must not be saved, or null. */
export function checkSettings(s: Settings): string | null {
  if (!emailOk(s.email)) return "Check the general email address.";
  if (!phoneOk(s.phone)) return "Check the main phone number.";
  if (!phoneOk(s.mobile)) return "Check the main mobile number.";
  if (!s.tagline || !s.copyright) return "The footer line and the copyright line cannot be empty.";
  for (const key of officeKeys) {
    const o = s.offices[key];
    if (!o.name || !o.area || !o.address) return "Every office needs a name, a short location and an address.";
    if (!phoneOk(o.phone) || (o.mobile && !phoneOk(o.mobile))) return `Check the phone numbers of ${o.name}.`;
    if (!emailOk(o.email)) return `Check the email address of ${o.name}.`;
    const { lat, lon } = o.geo;
    if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180 && (lat || lon))) return `Check the map position of ${o.name}.`;
    for (const c of o.contacts) if (!c.name || !c.role || !phoneOk(c.phone)) return `Every contact of ${o.name} needs a name, a role and a phone number.`;
  }
  for (const m of s.mailboxes) if (!m.role || !emailOk(m.email)) return `Check the "Who to write to" entry ${m.role || m.email}.`;
  for (const n of socialNames) if (s.socials[n] && !/^https:\/\/[^\s]+$/i.test(s.socials[n])) return `The ${n} link must start with https://`;
  return null;
}
