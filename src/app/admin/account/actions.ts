"use server";

import { changeOwnPassword, requireAdmin } from "@/lib/server/auth";
import type { ActionResult } from "../ActionForm";

export async function changePassword(form: FormData): Promise<ActionResult> {
  await requireAdmin("any");
  const next = String(form.get("next") ?? "");
  if (next !== String(form.get("again") ?? "")) return { error: "The two new passwords are not the same." };
  const problem = await changeOwnPassword(String(form.get("current") ?? ""), next);
  return problem ? { error: problem } : { message: "Password changed. Other devices signed in with the old password are signed out." };
}
