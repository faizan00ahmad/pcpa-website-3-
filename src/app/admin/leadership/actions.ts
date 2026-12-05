"use server";

import { revalidatePath } from "next/cache";
import type { Chairman, Person } from "@/content/people";
import { requireAdmin } from "@/lib/server/auth";
import { BlockError, restoreBlock, saveBlock } from "@/lib/server/blocks";
import { chosen, saveUpload, UploadError } from "@/lib/server/files";
import { checkLeadership, getLeadership, LEADERSHIP_KEY, type Leadership } from "@/lib/server/leadership";
import type { ActionResult } from "../ActionForm";

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const year = (form: FormData, name: string) => Number(text(form, name, 4));
const web = (v: string) => v.replace(/^https?:\/\//i, "").replace(/\/+$/, "");

/** Uploads the picture chosen in a row, or keeps the one already saved. */
async function photo(form: FormData, field: string, keep: string): Promise<string> {
  const file = chosen(form.get(`${field}_file`));
  return file ? await saveUpload(file, "images") : keep;
}

export async function saveLeadership(form: FormData): Promise<ActionResult> {
  await requireAdmin("content");
  try {
    const cabinet: Person[] = [];
    for (let i = 0; i < Math.min(Number(form.get("cab_n")) || 0, 40); i++) {
      if (form.get(`cab_del_${i}`)) continue;
      const name = text(form, `cab_name_${i}`);
      if (!name) continue; // an empty extra row
      const person: Person = { name, title: text(form, `cab_title_${i}`), image: await photo(form, `cab_image_${i}`, text(form, `cab_keep_${i}`, 300)) };
      for (const [key, field, max] of [["org", "org", 200], ["address", "address", 300], ["web", "web", 200]] as const) {
        const v = key === "web" ? web(text(form, `cab_${field}_${i}`, max)) : text(form, `cab_${field}_${i}`, max);
        if (v) person[key] = v;
      }
      cabinet.push(person);
    }

    const formerChairmen: Chairman[] = [];
    for (let i = 0; i < Math.min(Number(form.get("ch_n")) || 0, 100); i++) {
      if (form.get(`ch_del_${i}`)) continue;
      const name = text(form, `ch_name_${i}`);
      if (!name) continue;
      formerChairmen.push({ name, from: year(form, `ch_from_${i}`), to: year(form, `ch_to_${i}`), photo: await photo(form, `ch_photo_${i}`, text(form, `ch_keep_${i}`, 300)) });
    }
    formerChairmen.sort((a, b) => b.from - a.from || b.to - a.to);

    const data: Leadership = { cabinet, formerChairmen, term: { from: year(form, "term_from"), to: year(form, "term_to") } };
    await saveBlock(LEADERSHIP_KEY, data, `Cabinet ${cabinet.length}, former chairmen ${formerChairmen.length}`, checkLeadership, await getLeadership());
  } catch (error) {
    if (error instanceof UploadError || error instanceof BlockError) return { error: error.message };
    throw error;
  }
  revalidatePath("/admin/leadership");
  return { message: "Saved. The website shows the change now." };
}

export async function restoreLeadership(form: FormData) {
  await requireAdmin("content");
  await restoreBlock(LEADERSHIP_KEY, Number(form.get("id")));
  revalidatePath("/admin/leadership");
}
