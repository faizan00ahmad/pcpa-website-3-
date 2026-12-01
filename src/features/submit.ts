"use server";

/* Public server actions: receive a website form, and report the status of a reference number. */
import { after } from "next/server";
import { mailSubmission } from "@/lib/server/mail";
import { attachmentError, type Attachment } from "@/features/attachments";
import { updateChoice } from "@/features/forms";
import { durableStorage } from "@/lib/server/db";
import { readableType, savePrivate, UploadError } from "@/lib/server/files";
import { allow } from "@/lib/server/rate";
import { contactMatches, createSubmission, formFor, getSubmission, summaryOf } from "@/lib/server/submissions";

export type SubmitResult = { ref: string; durable: boolean } | { error: string };

export async function submitForm(prefix: string, values: Record<string, string>, trap: string, uploads?: FormData): Promise<SubmitResult> {
  const config = formFor(prefix);
  // `trap` is a field people never see; only automated spam fills it in.
  if (!config || trap) return { error: "The form could not be accepted." };

  const data: Record<string, string> = {};
  const updating = values?.request_type === updateChoice;
  for (const field of config.fields) {
    if (field.type === "file") continue;
    if (field.type === "change" && !updating) {
      data[field.name] = "";
      continue;
    }
    const raw = typeof values?.[field.name] === "string" ? values[field.name].trim() : "";
    const value = field.type === "checkbox" ? (raw ? "Yes" : "No") : raw.slice(0, field.type === "textarea" ? 3000 : 200);
    if (field.required && (!value || (field.type === "checkbox" && value !== "Yes"))) return { error: `Please complete: ${field.label}` };
    data[field.name] = value;
  }
  if (updating && !config.fields.some((f) => f.type === "change" && data[f.name])) return { error: "Choose at least one detail to change." };

  // attached documents: only for fields that accept uploads, all checked before any is written
  const files = config.fields.filter((f) => f.type === "file" && f.upload).flatMap((f) => (uploads?.getAll(f.name) ?? []).filter((v): v is File => v instanceof File && v.size > 0));
  const problem = attachmentError(files);
  if (problem) return { error: problem };
  for (const f of config.fields) {
    if (f.type !== "file" || !f.upload || !f.required) continue;
    const given = (uploads?.getAll(f.name) ?? []).some((v) => v instanceof File && v.size > 0);
    if (!given) return { error: `Please attach: ${f.label}` };
  }
  try {
    for (const file of files) await readableType(file);
  } catch (error) {
    if (error instanceof UploadError) return { error: error.message };
    throw error;
  }
  if (!(await allow("submit", 10, 300, 60))) return { error: "Too many submissions just now. Please try again later." };

  const saved: Attachment[] = [];
  for (const file of files) saved.push({ file: await savePrivate(file), name: file.name.slice(0, 150), size: file.size });
  if (saved.length) data.attachments = JSON.stringify(saved);

  const ref = await createSubmission(config, data);
  after(() => mailSubmission(ref)); // emailed once the visitor has their answer
  return { ref, durable: durableStorage() };
}

export type TrackResult = { ref: string; kind: string; status: string; summary: string; createdAt: string; reply: string } | { error: string };

export async function trackReference(ref: string, contact: string): Promise<TrackResult> {
  if (typeof ref !== "string" || typeof contact !== "string") return { error: "Enter the reference number and your email or mobile." };
  if (!(await allow("track", 20, 600, 15))) return { error: "Too many attempts. Please wait a few minutes and try again." };
  const found = await getSubmission(ref.trim().toUpperCase());
  // One message for both cases, so reference numbers cannot be probed.
  if (!found || found.kind !== "Complaint" || !contactMatches(found.data, contact)) return { error: "No complaint matches this reference number and email or mobile." };
  return { ref: found.ref, kind: found.kind, status: found.status, summary: summaryOf(found.data, found.kind), createdAt: found.createdAt, reply: found.reply };
}
