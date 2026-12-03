import "server-only";
import { cabinet, formerChairmen, type Chairman, type Person } from "@/content/people";
import { getBlock } from "./blocks";

export const LEADERSHIP_KEY = "leadership";

export type Leadership = { cabinet: Person[]; formerChairmen: Chairman[]; term: { from: number; to: number } };

/** Cabinet, former chairmen and the current term. Falls back to the files in src/content until someone edits them. */
export async function getLeadership(): Promise<Leadership> {
  const data = await getBlock<Partial<Leadership>>(LEADERSHIP_KEY, {});
  return {
    cabinet: data.cabinet ?? cabinet,
    formerChairmen: data.formerChairmen ?? formerChairmen,
    term: data.term ?? { from: 2026, to: 2028 },
  };
}

/** Why this leadership content must not be saved, or null. */
export function checkLeadership(l: Leadership): string | null {
  if (!l.cabinet.length) return "The Cabinet cannot be empty.";
  for (const p of l.cabinet) if (!p.name || !p.title || !p.image) return "Every Cabinet member needs a name, a position and a photo.";
  for (const c of l.formerChairmen) {
    if (!c.name || !c.photo) return "Every former chairman needs a name and a photo.";
    if (!Number.isInteger(c.from) || !Number.isInteger(c.to) || c.from < 1900 || c.to < c.from || c.to > 2100) return `Check the years of ${c.name}.`;
  }
  if (!(l.term.from >= 1900 && l.term.to >= l.term.from && l.term.to <= 2100)) return "Check the years of the current term.";
  return null;
}
