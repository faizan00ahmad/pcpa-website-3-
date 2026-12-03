import "server-only";
import { electionDocs, electionStages, keyDates, meetings, previousElections, type ElectionCycle, type ElectionDoc, type ElectionStage, type KeyDate, type MeetingRow } from "@/content/events";
import { getBlock } from "./blocks";

export const EVENTS_KEY = "events";

export type Events = { keyDates: KeyDate[]; meetings: MeetingRow[]; electionStages: ElectionStage[]; electionDocs: ElectionDoc[]; previousElections: ElectionCycle[] };

/** Meetings, key dates and elections. Uses src/content/events.ts until someone saves them in the admin panel. */
export async function getEvents(): Promise<Events> {
  const d = await getBlock<Partial<Events>>(EVENTS_KEY, {});
  return {
    keyDates: d.keyDates ?? keyDates,
    meetings: d.meetings ?? meetings,
    electionStages: d.electionStages ?? electionStages,
    electionDocs: d.electionDocs ?? electionDocs,
    previousElections: d.previousElections ?? previousElections,
  };
}

const linkOk = (v?: string) => !v || /^(https?:\/\/|\/)/i.test(v);

export function checkEvents(e: Events): string | null {
  const refs = new Set<string>();
  for (const m of e.meetings) {
    if (!m.title || !m.date) return "Every meeting needs a title and a date.";
    if (refs.has(m.ref)) return `Two meetings have the reference ${m.ref}.`;
    refs.add(m.ref);
    if (![m.agenda, m.minutes, m.online].every(linkOk)) return `Check the links of "${m.title}" (they start with http://, https:// or /).`;
  }
  for (const k of e.keyDates) if (!k.title || !k.sort) return "Every key date needs a title and a date.";
  for (const s of e.electionStages) if (!s.label) return "Every election stage needs a name.";
  for (const d of e.electionDocs) if (!d.title || !linkOk(d.file)) return `Check the election document "${d.title}".`;
  for (const c of e.previousElections) for (const d of c.docs) if (!d.title || !d.file || !linkOk(d.file)) return `Check the documents of ${c.cycle} (each line: title | link).`;
  return null;
}
