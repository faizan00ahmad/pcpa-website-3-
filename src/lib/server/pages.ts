import "server-only";
import { defaultPages, type PageContent } from "@/lib/pages";
import { getBlock } from "./blocks";

export const PAGES_KEY = "pages";

/** Page wording. Uses src/content until someone saves it in the admin panel. */
export async function getPages(): Promise<PageContent> {
  return { ...defaultPages, ...(await getBlock<Partial<PageContent>>(PAGES_KEY, {})) };
}
