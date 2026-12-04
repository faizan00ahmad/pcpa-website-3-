import * as about from "@/content/about";
import { fees, procedureSteps } from "@/content/membership";
import { join, lines, pairs, paragraphs, rows } from "./lines";

/* The wording of the About, Membership and Complaint guideline pages, editable in the admin panel. */

export type Card = { title: string; text: string; icon?: string };
export type PageContent = {
  intro: string;
  vision: string;
  mission: string;
  history: string[];
  milestones: Card[];
  whatWeDo: Card[];
  principles: Card[];
  howWeDeliver: Card[];
  objectives: Card[];
  governance: Card[];
  affiliations: Card[];
  procedure: { title: string; note: string }[];
  fees: { category: string; fresh: string; renewal: string }[];
  feeNotes: string[];
  guidelines: string[];
  careersIntro: string;
};

export const defaultPages: PageContent = {
  intro: about.intro,
  vision: about.vision,
  mission: about.mission,
  history: about.history,
  milestones: about.milestones,
  whatWeDo: about.whatWeDo,
  principles: about.principles,
  howWeDeliver: about.howWeDeliver,
  objectives: about.objectives,
  governance: about.governance,
  affiliations: about.affiliations,
  procedure: procedureSteps,
  fees: fees.rows,
  feeNotes: fees.notes,
  guidelines: [
    "Be specific: name the company, date and document or decision concerned.",
    "Keep to facts. Avoid personal remarks about individuals.",
    "Attach supporting evidence to the form (up to 5 files).",
    "Do not post confidential documents on public channels.",
    "Every submission receives a reference number so that you can track its status.",
  ],
  careersIntro: "If you would like to be considered for a position with PCPA, send us your CV. We keep it on file and contact you when a suitable opening comes up.",
};

export type Kind = "text" | "paragraphs" | "lines" | "cards" | "steps" | "fees";
export const fields: { group: string; key: keyof PageContent; label: string; kind: Kind }[] = [
  { group: "About: overview", key: "intro", label: "Introduction", kind: "text" },
  { group: "About: overview", key: "whatWeDo", label: "What we do", kind: "cards" },
  { group: "About: history", key: "history", label: "Our story", kind: "paragraphs" },
  { group: "About: history", key: "milestones", label: "PCPA in brief", kind: "cards" },
  { group: "About: vision and mission", key: "vision", label: "Vision", kind: "text" },
  { group: "About: vision and mission", key: "principles", label: "How we achieve our vision", kind: "cards" },
  { group: "About: vision and mission", key: "mission", label: "Mission", kind: "text" },
  { group: "About: vision and mission", key: "howWeDeliver", label: "How we deliver our mission", kind: "cards" },
  { group: "About: other pages", key: "objectives", label: "Objectives", kind: "cards" },
  { group: "About: other pages", key: "governance", label: "Governance", kind: "cards" },
  { group: "About: other pages", key: "affiliations", label: "Affiliations", kind: "cards" },
  { group: "Membership", key: "procedure", label: "Membership procedure steps", kind: "steps" },
  { group: "Membership", key: "fees", label: "Fee schedule", kind: "fees" },
  { group: "Membership", key: "feeNotes", label: "Notes under the fee schedule", kind: "lines" },
  { group: "Other pages", key: "guidelines", label: "Complaint guidelines", kind: "lines" },
  { group: "Other pages", key: "careersIntro", label: "Careers page introduction", kind: "text" },
];

export const help: Record<Kind, string> = {
  text: "",
  paragraphs: "Leave an empty line between paragraphs.",
  lines: "One point per line.",
  cards: "One card per line: Title | Text",
  steps: "One step per line, in order: Step | Explanation",
  fees: "One line per class: Category | New membership fee | Renewal fee",
};

export function format(kind: Kind, value: unknown): string {
  if (kind === "text") return String(value);
  if (kind === "paragraphs") return (value as string[]).join("\n\n");
  if (kind === "lines") return (value as string[]).join("\n");
  if (kind === "cards") return (value as Card[]).map((c) => join([c.title, c.text])).join("\n");
  if (kind === "steps") return (value as PageContent["procedure"]).map((s) => join([s.title, s.note])).join("\n");
  return (value as PageContent["fees"]).map((f) => join([f.category, f.fresh, f.renewal])).join("\n");
}

/** `previous` keeps the icon of a card that already existed (by title, else by position). */
export function parse(kind: Kind, text: string, previous?: unknown): unknown {
  if (kind === "text") return text.replace(/\s*\r?\n\s*/g, " ").trim();
  if (kind === "paragraphs") return paragraphs(text);
  if (kind === "lines") return lines(text);
  if (kind === "steps") return pairs(text).map(([title, note]) => ({ title, note }));
  if (kind === "fees") return rows(text).map(([category, fresh = "", renewal = ""]) => ({ category, fresh, renewal }));
  const old = (previous ?? []) as Card[];
  return pairs(text).map(([title, body], i) => {
    const icon = (old.find((c) => c.title === title) ?? old[i])?.icon;
    return { title, text: body, ...(icon ? { icon } : {}) };
  });
}

export function checkPages(p: PageContent): string | null {
  for (const f of fields) {
    const v = p[f.key];
    if (!v.length) return `"${f.label}" cannot be empty.`;
    if ((f.kind === "cards" || f.kind === "steps") && (v as { title: string; text?: string; note?: string }[]).some((c) => !c.title || !(c.text ?? c.note))) return `"${f.label}": every line needs both parts, separated by |`;
    if (f.kind === "cards" || f.kind === "steps" || f.kind === "lines" || f.kind === "paragraphs") {
      const keys = (v as (string | { title: string })[]).map((x) => (typeof x === "string" ? x : x.title));
      if (new Set(keys).size !== keys.length) return `"${f.label}": two lines are the same.`;
    }
    if (f.kind === "fees" && (v as PageContent["fees"]).some((r) => !r.category || !r.fresh || !r.renewal)) return "Every fee line needs a category and both amounts.";
  }
  return null;
}
