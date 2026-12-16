"use server";

/* Public server actions: receive a website form, and report the status of a reference number. */
import { after } from "next/server";
import { applicationPdf, applicationQr, applicationUrl, mailApplicant, mailSubmission, publishApplication } from "@/lib/server/mail";
import { attachmentError, type Attachment } from "@/features/attachments";
import { updateChoice } from "@/features/forms";
import { memberNoPattern } from "@/lib/comparison";
import { durableStorage } from "@/lib/server/db";
import { privateSpaceLeft, readableType, removePrivate, savePrivate, UploadError } from "@/lib/server/files";
import { matchMembership } from "@/lib/server/membership";
import { allow } from "@/lib/server/rate";
import { contactMatches, createSubmission, formFor, getSubmission, summaryOf } from "@/lib/server/submissions";

export type SubmitResult = { ref: string; durable: boolean; /** membership applications: the PCPA-C-4821 reference; applications, renewals and updates: the PDF to download (base64), its download link and that link as a QR code */ pre?: string; pdf?: string; link?: string; qr?: string } | { error: string };

export async function submitForm(prefix: string, values: Record<string, string>, trap: string, uploads?: FormData): Promise<SubmitResult> {
  const config = formFor(prefix);
  // `trap` is a field people never see; only automated spam fills it in.
  if (!config || trap) return { error: "The form could not be accepted." };

  const data: Record<string, string> = {};
  const updating = values?.request_type === updateChoice;
  for (const field of config.fields) {
    if (field.type === "file") continue;
    // a field that is not shown for this choice is neither required nor kept
    if (field.showIf && data[field.showIf.field] !== field.showIf.value) {
      data[field.name] = "";
      continue;
    }
    const raw = typeof values?.[field.name] === "string" ? values[field.name].trim() : "";
    const value = field.type === "checkbox" ? (raw ? "Yes" : "No") : raw.slice(0, field.type === "textarea" || field.type === "update" ? 3000 : 200);
    if (field.required && (!value || (field.type === "checkbox" && value !== "Yes"))) return { error: `Please complete: ${field.label}` };
    data[field.name] = value;
  }

  // attached documents: only for fields that accept uploads, all checked before any is written
  const files = config.fields.filter((f) => f.type === "file" && f.upload && (!f.showIf || data[f.showIf.field] === f.showIf.value)).flatMap((f) => (uploads?.getAll(f.name) ?? []).filter((v): v is File => v instanceof File && v.size > 0));
  // an update must change something: a ticked detail, a new picture or logo, or a description
  if (updating && !files.length && !data.new_other && !config.fields.some((f) => f.type === "update" && data[f.name])) return { error: "Choose at least one detail to change." };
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
  if (files.length) {
    // uploads are stricter: few per hour from one address, and never beyond the space set aside for them
    if (!(await allow("upload", 4, 60, 60))) return { error: "Too many attachments just now. Please try again later or email the documents to the Secretariat." };
    if (!(await privateSpaceLeft(files.reduce((n, f) => n + f.size, 0)))) return { error: "Attachments cannot be accepted right now. Please email the documents to the Secretariat." };
  }

  // complaints and suggestions: the class and company come from the directory here, never from the browser
  if (config.prefix === "CMP" || config.prefix === "SUG" || config.prefix === "REN") await matchMembership(data, config.prefix === "REN");
  // a renewal or update types no company name: the member list names it, for the email subject and the records
  if (config.prefix === "REN" && data.member_company) data.company = data.member_company;
  if (config.prefix === "REN" && !memberNoPattern.test(data.membership)) return { error: "Choose your membership class and enter your membership number." };

  const saved: Attachment[] = [];
  let ref: string;
  try {
    for (const file of files) saved.push({ file: await savePrivate(file), name: file.name.slice(0, 150), size: file.size });
    if (saved.length) data.attachments = JSON.stringify(saved);
    ref = await createSubmission(config, data);
  } catch (error) {
    // nothing is kept of a submission that failed
    for (const a of saved) await removePrivate(a.file);
    throw error;
  }
  // emailed once the visitor has their answer; an applicant also gets their own copy
  after(async () => {
    await mailSubmission(ref);
    if (config.prefix === "MEM" || config.prefix === "REN") await mailApplicant(ref);
  });
  // saved before the screen, the emails and the QR code are made, so they all carry the same link
  if (config.prefix === "MEM" || config.prefix === "REN") await publishApplication(ref);
  // a renewal or update is known by its request number
  if (config.prefix === "REN") {
    const pdf = await applicationPdf(ref).catch(() => undefined);
    // Vercel cuts off an answer of more than 4.5 MB: a PDF with large pictures is fetched through its link instead
    return { ref: data.pre_ref, durable: durableStorage(), pdf: pdf && pdf.length < 3_500_000 ? pdf : undefined, link: await applicationUrl(ref).catch(() => undefined), qr: await applicationQr(ref).catch(() => undefined) };
  }
  if (config.prefix === "MEM") return { ref, durable: durableStorage(), pre: data.pre_ref, pdf: await applicationPdf(ref).catch(() => undefined), qr: await applicationQr(ref).catch(() => undefined) };
  return { ref, durable: durableStorage() };
}

export type TrackResult = { ref: string; kind: string; status: string; summary: string; createdAt: string; reply: string } | { error: string };

export async function trackReference(ref: string, contact: string): Promise<TrackResult> {
  if (typeof ref !== "string" || typeof contact !== "string") return { error: "Enter the reference number and your email or mobile." };
  if (!(await allow("track", 20, 600, 15))) return { error: "Too many attempts. Please wait a few minutes and try again." };
  const found = await getSubmission(ref.trim().toUpperCase());
  // One message for both cases, so reference numbers cannot be probed.
  if (!found || (found.kind !== "Complaint" && found.kind !== "Suggestion") || !contactMatches(found.data, contact)) return { error: "No complaint or suggestion matches this reference number and email or mobile." };
  return { ref: found.ref, kind: found.kind, status: found.status, summary: summaryOf(found.data, found.kind), createdAt: found.createdAt, reply: found.reply };
}
