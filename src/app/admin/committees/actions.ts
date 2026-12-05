"use server";

import { revalidatePath } from "next/cache";
import type { Committee } from "@/content/committees";
import { checkCommittees, defaultCommittees, parsePeople, type CommitteesData, type Portrait } from "@/lib/committees";
import { requireAdmin } from "@/lib/server/auth";
import { BlockError, restoreBlock, saveBlock } from "@/lib/server/blocks";
import { COMMITTEES_KEY } from "@/lib/server/committees";
import { chosen, saveUpload, UploadError } from "@/lib/server/files";
import type { ActionResult } from "../ActionForm";

const text = (form: FormData, name: string, max = 200) => String(form.get(name) ?? "").trim().slice(0, max);
const count = (form: FormData, name: string, max: number) => Math.min(Number(form.get(name)) || 0, max);
const slugify = (s: string) => s.toLowerCase().replace(/\bcommittee\b/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "committee";

export async function saveCommittees(form: FormData): Promise<ActionResult> {
  await requireAdmin("content");
  try {
    const list: Committee[] = [];
    for (let i = 0; i < count(form, "c_n", 40); i++) {
      const name = text(form, `c_name_${i}`);
      if (form.get(`c_del_${i}`) || !name) continue;
      const c: Committee = {
        slug: text(form, `c_slug_${i}`, 60) || slugify(name),
        name,
        icon: text(form, `c_icon_${i}`, 20) || "users",
        group: text(form, `c_group_${i}`) === "main" ? "main" : "other",
        members: parsePeople(text(form, `c_members_${i}`, 20000)),
      };
      for (const [key, max] of [["purpose", 2000], ["note", 500], ["doc", 20]] as const) {
        const v = text(form, `c_${key}_${i}`, max);
        if (v) c[key] = v;
      }
      const [convener] = parsePeople(text(form, `c_convener_${i}`, 400));
      const [coConvener] = parsePeople(text(form, `c_co_${i}`, 400));
      if (convener) c.convener = convener;
      if (coConvener) c.coConvener = coConvener;
      list.push(c);
    }

    const portraits: Portrait[] = [];
    for (let i = 0; i < count(form, "p_n", 400); i++) {
      if (form.get(`p_del_${i}`)) continue;
      const name = text(form, `p_name_${i}`);
      const file = chosen(form.get(`p_file_${i}`));
      const keep = text(form, `p_keep_${i}`, 300);
      if (!name && !file) continue;
      portraits.push({ name, company: text(form, `p_company_${i}`), photo: file ? await saveUpload(file, "images") : keep });
    }

    const [person] = parsePeople(text(form, "chief", 400));
    const data: CommitteesData = {
      committees: list,
      chief: { ...defaultCommittees.chief, person: person ?? { name: "", company: "" }, text: text(form, "chief_text", 600) },
      regional: parsePeople(text(form, "regional", 10000)),
      notice: text(form, "notice", 600),
      portraits,
    };
    await saveBlock(COMMITTEES_KEY, data, `Committees ${list.length}, portraits ${portraits.length}`, checkCommittees, defaultCommittees);
  } catch (error) {
    if (error instanceof UploadError || error instanceof BlockError) return { error: error.message };
    throw error;
  }
  revalidatePath("/admin/committees");
  return { message: "Saved. The website shows the change now." };
}

export async function restoreCommittees(form: FormData) {
  await requireAdmin("content");
  await restoreBlock(COMMITTEES_KEY, Number(form.get("id")));
  revalidatePath("/admin/committees");
}
