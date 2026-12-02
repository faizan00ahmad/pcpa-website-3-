import "server-only";
import { revalidatePath, revalidateTag } from "next/cache";

/*
 * Data read from the database is cached under tags. A save in the admin panel invalidates the tags it touched,
 * so the website shows the change at once, while ordinary visits do not query the database again.
 * The cache also expires after a minute, as a safety net if a process misses an invalidation.
 */
export const tags = {
  news: "news",
  documents: "documents",
  members: "members",
  block: (key: string) => `block:${key}`,
} as const;

export const CACHE_SECONDS = 60;

export function invalidate(...names: string[]) {
  for (const name of names) revalidateTag(name);
  revalidatePath("/", "layout");
}
