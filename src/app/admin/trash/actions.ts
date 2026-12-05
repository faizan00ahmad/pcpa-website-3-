"use server";

import { revalidatePath } from "next/cache";
import { logAudit } from "@/lib/server/audit";
import { requireAdmin } from "@/lib/server/auth";
import { purgeDeleted, restoreDeleted } from "@/lib/server/trash";
import type { ActionResult } from "../ActionForm";

export async function restoreItem(form: FormData): Promise<ActionResult> {
  const me = await requireAdmin("any");
  const result = await restoreDeleted(Number(form.get("id")), me.role);
  if ("error" in result) return result;
  await logAudit("Restored deleted item", result.ref, result.title);
  revalidatePath("/admin/trash");
}

export async function purgeItem(form: FormData) {
  const me = await requireAdmin("any");
  const item = await purgeDeleted(Number(form.get("id")), me.role);
  if (item) await logAudit("Removed for good", item.ref, item.title);
  revalidatePath("/admin/trash");
}
