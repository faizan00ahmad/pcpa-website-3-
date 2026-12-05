import { chiefCoordinator, committees, publicVsConfidential, regionalCoordinators, type Committee, type CommitteeMember } from "@/content/committees";
import { ecAssociate, ecCorporate, ecDeclared, ecTitle, type EcClass, type Member } from "@/content/ec-2026-28";
import { photoOf } from "@/content/member-photos";
import { join, rows } from "./lines";

export type Portrait = { name: string; company: string; photo: string };

export type CommitteesData = {
  committees: Committee[];
  chief: { person: CommitteeMember; text: string; doc?: string };
  regional: CommitteeMember[];
  notice: string;
  portraits: Portrait[];
};

export type ExecutiveData = { title: string; declared: string; corporate: Member[]; associate: Member[] };

export const defaultCommittees: CommitteesData = { committees, chief: chiefCoordinator, regional: regionalCoordinators, notice: publicVsConfidential, portraits: [] };
export const defaultExecutive: ExecutiveData = { title: ecTitle, declared: ecDeclared, corporate: ecCorporate, associate: ecAssociate };

const plain = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** A portrait uploaded in the admin panel wins; otherwise the pictures that came with the website. Name AND company must agree. */
export function portraitOf(portraits: Portrait[], name: string, company: string): string | undefined {
  const n = plain(name);
  const c = plain(company);
  const own = portraits.find((p) => plain(p.name) === n && plain(p.company) && c.includes(plain(p.company)));
  return own?.photo ?? photoOf(name, company);
}

export const parsePeople = (text: string): CommitteeMember[] =>
  rows(text).map(([name, company = "", area = "", mobile = "", title = "", post = ""]) => ({
    name,
    company,
    ...(area ? { area } : {}),
    ...(mobile ? { mobile } : {}),
    ...(title ? { title } : {}),
    ...(post ? { post } : {}),
  }));
export const formatPeople = (list: CommitteeMember[]) => list.map((m) => join([m.name, m.company, m.area, m.mobile, m.title, m.post])).join("\n");

/** Lines of "membership no | name | company". */
export const parseExecutive = (text: string, cls: EcClass): Member[] => rows(text).map(([ms, person = "", company = ""], i) => ({ sr: i + 1, ms, person, company, cls }));
export const formatExecutive = (list: Member[]) => list.map((m) => `${m.ms} | ${m.person} | ${m.company}`).join("\n");

export function checkCommittees(d: CommitteesData): string | null {
  const seen = new Set<string>();
  for (const c of d.committees) {
    if (!c.name) return "Every committee needs a name.";
    if (!/^[a-z0-9-]+$/.test(c.slug) || c.slug === "regional-coordinators" || seen.has(c.slug)) return `Two committees cannot share a name (${c.name}).`;
    seen.add(c.slug);
    for (const m of [...(c.convener ? [c.convener] : []), ...(c.coConvener ? [c.coConvener] : []), ...c.members])
      if (!m.name || !m.company) return `${c.name}: every person needs a name and a company, written as Name | Company | City.`;
  }
  if (!d.chief.person.name || !d.chief.person.company) return "The Chief Coordinator needs a name and a company.";
  if (d.regional.some((m) => !m.name || !(m.company || m.area))) return "Every Regional Coordinator needs a name, and a company or a region.";
  if (d.portraits.some((p) => !p.name || !p.company || !p.photo)) return "Every portrait needs a name, a company and a picture.";
  return null;
}

export function checkExecutive(d: ExecutiveData): string | null {
  if (!d.title) return "The title of the Executive Committee is required.";
  if (!d.corporate.length && !d.associate.length) return "The Executive Committee cannot be empty.";
  if ([...d.corporate, ...d.associate].some((m) => !m.ms || !m.person || !m.company)) return "Every line needs a membership number, a name and a company: 778 | Name | Company";
  return null;
}
