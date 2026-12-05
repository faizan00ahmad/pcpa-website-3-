"use server";

import { revalidatePath } from "next/cache";
import { checkExecutive, defaultExecutive, parseExecutive, type ExecutiveData } from "@/lib/committees";
import { requireAdmin } from "@/lib/server/auth";
import { BlockError, restoreBlock, saveBlock } from "@/lib/server/blocks";
import { EXECUTIVE_KEY } from "@/lib/server/committees";
import type { ActionResult } from "../ActionForm";

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);

export async function saveExecutive(form: FormData): Promise<ActionResult> {
  await requireAdmin("content");
  const data: ExecutiveData = {
    title: text(form, "title"),
    declared: text(form, "declared", 40),
    corporate: parseExecutive(text(form, "corporate", 20000), "Corporate"),
    associate: parseExecutive(text(form, "associate", 20000), "Associate"),
  };
  try {
    await saveBlock(EXECUTIVE_KEY, data, `Corporate ${data.corporate.length}, associate ${data.associate.length}`, checkExecutive, defaultExecutive);
  } catch (error) {
    if (error instanceof BlockError) return { error: error.message };
    throw error;
  }
  revalidatePath("/admin/executive-committee");
  return { message: "Saved. The website shows the change now." };
}

export async function restoreExecutive(form: FormData) {
  await requireAdmin("content");
  await restoreBlock(EXECUTIVE_KEY, Number(form.get("id")));
  revalidatePath("/admin/executive-committee");
}
