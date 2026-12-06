import "server-only";
import { unstable_cache } from "next/cache";
import { cache } from "react";
import type { DirectoryEntry } from "@/content/directory";
import type { DocItem } from "@/content/documents";
import type { NewsPost } from "@/content/news";
import { CACHE_SECONDS, tags } from "./cache";
import { db } from "./db";

const cached = <T,>(name: string, tag: string, load: () => Promise<T>) => unstable_cache(load, [name], { tags: [tag], revalidate: CACHE_SECONDS });

/* What the website and the admin panel read: news, documents and members, straight from the database. */

export type NewsRow = NewsPost & { draft: boolean };
export type MemberRow = DirectoryEntry & { id: number };

export const getAllNews = cache(
  cached("news", tags.news, async (): Promise<NewsRow[]> => {
    const rows = (await (await db()).execute("SELECT published, data FROM news ORDER BY position, slug")).rows;
    return rows.map((r) => ({ ...(JSON.parse(String(r.data)) as NewsPost), draft: !Number(r.published) }));
  }),
);

/** Published posts only. */
export const getNews = async () => (await getAllNews()).filter((n) => !n.draft);

/** When a document is dated: its date ("12 Oct 2026"), else the start of its year, else the oldest. */
const docTime = (d: DocItem) => {
  const t = d.date ? Date.parse(`${d.date} UTC`) : NaN;
  return Number.isFinite(t) ? t : d.year ? Date.UTC(Number(d.year), 0, 1) : 0;
};

/** The membership forms stay on top in their saved order; every other document follows, newest first (same date: saved order). */
export const getDocuments = cache(
  cached("documents", tags.documents, async (): Promise<DocItem[]> => {
    const rows = (await (await db()).execute("SELECT data FROM documents ORDER BY position, id")).rows;
    const all = rows.map((r) => JSON.parse(String(r.data)) as DocItem);
    const forms = (d: DocItem) => d.category === "Membership Forms";
    return all.sort((a, b) => Number(forms(b)) - Number(forms(a)) || (forms(a) ? 0 : docTime(b) - docTime(a)));
  }),
);

export function toMember(r: Record<string, unknown>): MemberRow {
  return {
    id: Number(r.id),
    no: String(r.no),
    cls: r.cls === "Associate" ? "Associate" : "Corporate",
    company: String(r.company),
    city: String(r.city ?? ""),
    person: r.person ? String(r.person) : undefined,
    email: r.email ? String(r.email) : undefined,
    photo: r.photo ? String(r.photo) : undefined,
  };
}

/** The public directory: active members, Corporate first, each class in the order added. */
export const getMembers = cache(cached("members", tags.members, async () => (await (await db()).execute("SELECT * FROM members WHERE status = 'Active' ORDER BY cls DESC, id")).rows.map(toMember)));

/* Everything the office keeps about a member: for the admin panel and the member's own portal, never for public pages. */
export type MemberRecord = MemberRow & { status: string; joined: string; feeYear: string; paidOn: string; portal: boolean };

const toRecord = (r: Record<string, unknown>): MemberRecord => ({
  ...toMember(r),
  status: String(r.status ?? "Active"),
  joined: String(r.joined ?? ""),
  feeYear: String(r.fee_year ?? ""),
  paidOn: String(r.paid_on ?? ""),
  portal: Boolean(r.portal_hash),
});

export async function getAllMembers(): Promise<MemberRecord[]> {
  return (await (await db()).execute("SELECT * FROM members ORDER BY cls DESC, id")).rows.map(toRecord);
}

export async function getMemberRecord(id: number): Promise<MemberRecord | null> {
  const r = (await (await db()).execute({ sql: "SELECT * FROM members WHERE id = ?", args: [id] })).rows[0];
  return r ? toRecord(r) : null;
}
