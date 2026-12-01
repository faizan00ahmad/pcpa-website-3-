import "server-only";
import { cache } from "react";
import type { DirectoryEntry } from "@/content/directory";
import type { DocItem } from "@/content/documents";
import type { NewsPost } from "@/content/news";
import { db } from "./db";

/* What the website and the admin panel read: news, documents and members, straight from the database. */

export type NewsRow = NewsPost & { draft: boolean };
export type MemberRow = DirectoryEntry & { id: number };

export const getAllNews = cache(async (): Promise<NewsRow[]> => {
  const rows = (await (await db()).execute("SELECT published, data FROM news ORDER BY position, slug")).rows;
  return rows.map((r) => ({ ...(JSON.parse(String(r.data)) as NewsPost), draft: !Number(r.published) }));
});

/** Published posts only. */
export const getNews = async () => (await getAllNews()).filter((n) => !n.draft);

/** Featured documents first, then the rest in their saved order. */
export const getDocuments = cache(async (): Promise<DocItem[]> => {
  const rows = (await (await db()).execute("SELECT data FROM documents ORDER BY position, id")).rows;
  const all = rows.map((r) => JSON.parse(String(r.data)) as DocItem);
  return all.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
});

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

/** Corporate members first, each class in the order added. */
export const getMembers = cache(async () => (await (await db()).execute("SELECT * FROM members ORDER BY cls DESC, id")).rows.map(toMember));
