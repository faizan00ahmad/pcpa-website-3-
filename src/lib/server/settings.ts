import "server-only";
import { defaultSettings, type Settings } from "@/lib/settings";
import { getBlock } from "./blocks";

export const SETTINGS_KEY = "site";

/** Contact details, offices and social links. Uses src/content/site.ts until someone saves them in the admin panel. */
export async function getSettings(): Promise<Settings> {
  return { ...defaultSettings, ...(await getBlock<Partial<Settings>>(SETTINGS_KEY, {})) };
}
