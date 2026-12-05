"use server";

import { revalidatePath } from "next/cache";
import { checkPages, defaultPages, fields, parse, type PageContent } from "@/lib/pages";
import { requireAdmin } from "@/lib/server/auth";
import { BlockError, restoreBlock, saveBlock } from "@/lib/server/blocks";
import { getPages, PAGES_KEY } from "@/lib/server/pages";
import type { ActionResult } from "../ActionForm";

export async function savePages(form: FormData): Promise<ActionResult> {
  await requireAdmin("content");
  const current = await getPages();
  const data = Object.fromEntries(fields.map((f) => [f.key, parse(f.kind, String(form.get(f.key) ?? "").slice(0, 20000), current[f.key])])) as PageContent;
  try {
    await saveBlock(PAGES_KEY, data, "Page wording", checkPages, defaultPages);
  } catch (error) {
    if (error instanceof BlockError) return { error: error.message };
    throw error;
  }
  revalidatePath("/admin/pages");
  return { message: "Saved. The website shows the change now." };
}

export async function restorePages(form: FormData) {
  await requireAdmin("content");
  await restoreBlock(PAGES_KEY, Number(form.get("id")));
  revalidatePath("/admin/pages");
}
