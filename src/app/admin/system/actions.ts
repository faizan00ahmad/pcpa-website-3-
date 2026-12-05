"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { logAudit } from "@/lib/server/audit";
import { requireAdmin, signOutEverywhere } from "@/lib/server/auth";
import { mailConfigured, mailSubmission } from "@/lib/server/mail";
import { listSubmissions } from "@/lib/server/submissions";
import type { ActionResult } from "../ActionForm";

const BATCH = 20;

/** Sends submissions whose email failed or was never sent, oldest of the batch first. */
export async function retryEmails(): Promise<ActionResult> {
  await requireAdmin("owner");
  if (!mailConfigured()) return { error: "Email is not set up on this server yet." };
  const { rows, total } = await listSubmissions({ mail: "problem" }, BATCH);
  let sent = 0;
  for (const r of rows.reverse()) if (await mailSubmission(r.ref)) sent++;
  await logAudit("Resent emails", "", `${sent} of ${rows.length} sent`);
  revalidatePath("/admin", "layout");
  const left = total - sent;
  return { message: `${sent} sent.${left ? ` ${left} still waiting; open a submission to see why, or press again.` : ""}` };
}

export async function endAllSessions() {
  await requireAdmin("owner");
  await signOutEverywhere();
  await logAudit("Signed out everywhere");
  redirect("/admin/login");
}
