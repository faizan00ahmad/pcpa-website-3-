"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { statusesFor } from "@/features/statuses";
import { attachmentsOf } from "@/features/attachments";
import { logAudit } from "@/lib/server/audit";
import { requireAdmin } from "@/lib/server/auth";
import { removePrivate } from "@/lib/server/files";
import { mailSubmission } from "@/lib/server/mail";
import { deleteSubmission, getSubmission, updateSubmission } from "@/lib/server/submissions";

export async function saveSubmission(form: FormData) {
  await requireAdmin();
  const found = await getSubmission(String(form.get("ref")));
  if (!found) redirect("/admin/submissions");
  const status = String(form.get("status"));
  await updateSubmission(
    found.ref,
    statusesFor(found.kind).includes(status) ? status : found.status,
    String(form.get("reply") ?? "").trim().slice(0, 1000),
    String(form.get("notes") ?? "").trim().slice(0, 3000),
  );
  await logAudit("Updated submission", found.ref, `${statusesFor(found.kind).includes(status) ? status : found.status}${String(form.get("reply") ?? "").trim() ? " (reply written)" : ""}`);
  revalidatePath("/admin", "layout");
  redirect(`/admin/submissions/${found.ref}?saved=1`);
}

export async function removeSubmission(form: FormData) {
  await requireAdmin();
  const ref = String(form.get("ref"));
  const found = await getSubmission(ref);
  await deleteSubmission(ref);
  for (const a of found ? attachmentsOf(found.data) : []) await removePrivate(a.file);
  if (found) await logAudit("Deleted submission", ref, found.kind);
  revalidatePath("/admin", "layout");
  redirect("/admin/submissions");
}

export async function resendEmail(form: FormData) {
  await requireAdmin();
  const found = await getSubmission(String(form.get("ref")));
  if (!found) redirect("/admin/submissions");
  const sent = await mailSubmission(found.ref);
  await logAudit("Resent email", found.ref, sent ? "sent" : "failed");
  revalidatePath("/admin", "layout");
  redirect(`/admin/submissions/${found.ref}`);
}
