import "server-only";
import nodemailer from "nodemailer";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { site } from "@/content/site";
import { attachmentsOf } from "@/features/attachments";
import { applyConfirmation, updateChoice } from "@/features/forms";
import { senderEmail } from "../contact";
import { extraDetails, matchedMember } from "../extras";
import { applicationLink, qrPng, unseal } from "./application-link";
import { db } from "./db";
import { readPrivate } from "./files";
import { formFor, getByDownloadKey, getSubmission, type Submission } from "./submissions";

/*
 * Emails every website form to HR with a copy to the Secretary General, through the PCPA mail server.
 * Settings come from .env.local (or the hosting control panel), never from the code:
 *   SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, and optionally MAIL_FROM, MAIL_TO, MAIL_CC, MAIL_CHIEF_COORDINATOR, MAIL_TEST_TO.
 * MAIL_TEST_TO sends everything to that one address only, for trying the setup safely.
 */

const MAX_ATTACHED = 15 * 1024 * 1024; // many mail servers refuse more

function settings() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_TO, MAIL_CC, MAIL_TEST_TO, MAIL_CHIEF_COORDINATOR } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) return null;
  // No built-in recipients: a test copy of the site must never email the real people by accident.
  const to = MAIL_TEST_TO || MAIL_TO;
  if (!to) return null;
  const port = Number(SMTP_PORT) || 465;
  return {
    transport: { host: SMTP_HOST, port, secure: port === 465, auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 20_000, socketTimeout: 60_000 },
    from: MAIL_FROM || SMTP_USER,
    to,
    cc: MAIL_TEST_TO ? undefined : MAIL_CC || undefined,
    /** the Chief Coordinator is told of every membership application, to coordinate it with the regional coordinator */
    chief: MAIL_TEST_TO ? undefined : MAIL_CHIEF_COORDINATOR || undefined,
  };
}

export const mailConfigured = () => settings() !== null;

/** The one number people quote: PCPA-4821 for a membership application, otherwise the submission's own reference. */
const referenceOf = (s: Submission) => s.data.pre_ref || s.ref;

/** "Membership Application - Company - PCPA-4821" */
function subjectOf(s: Submission): string {
  const type =
    s.kind === "Membership renewal"
      ? s.data.request_type === updateChoice
        ? "Membership Update"
        : "Membership Renewal"
      : s.kind.replace(/\b\w/g, (c) => c.toUpperCase());
  const who = s.data.company || s.data.person || "";
  const position = s.kind === "Career application" && s.data.subject ? `${s.data.subject} - ` : "";
  return [type, `${position}${who}`.trim(), referenceOf(s)].filter(Boolean).join(" - ").replace(/[\r\n]+/g, " ");
}

/** The filled-in fields, with the labels the visitor saw. */
function linesOf(s: Submission): [string, string][] {
  const fields = formFor(s.ref.split("-")[1])?.fields ?? [];
  const rows: [string, string][] = [];
  if (s.data.pre_ref) rows.push(["Application reference number", s.data.pre_ref]);
  for (const f of fields) {
    if (f.type === "file") continue;
    const value = s.data[f.name];
    if (!value) continue;
    rows.push([f.label.replace(/\?\s*\(Renew \/ Update\)/, "?"), value]);
    if (f.name === "membership") rows.push(...matchedMember(s.data));
  }
  rows.push(...extraDetails(s.data, fields));
  const files = attachmentsOf(s.data);
  if (files.length) rows.push(["Documents", files.map((a) => a.name).join(", ")]);
  return rows;
}

/** The CEO photo sent with a membership application, ready to be drawn in the PDF. */
async function ceoPhoto(s: Submission, doc: PDFDocument) {
  if (s.ref.split("-")[1] !== "MEM") return null;
  const file = attachmentsOf(s.data).find((a) => /\.(jpe?g|png)$/i.test(a.name));
  const bytes = file && (await readPrivate(file.file));
  if (!bytes) return null;
  try {
    return await (bytes[0] === 0x89 ? doc.embedPng(bytes) : doc.embedJpg(bytes));
  } catch {
    return null; // a damaged picture must not stop the PDF
  }
}

/** A plain A4 summary of the submission. Characters the built-in font cannot draw are shown as "?". */
async function pdfOf(s: Submission, title: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const printable = (t: string) => t.replace(/[^\n\x20-\x7e\xa0-\xff–—‘’“”•]/g, "?");
  const wrap = (text: string, width: number, size: number) => {
    const out: string[] = [];
    for (const paragraph of printable(text).split("\n")) {
      let line = "";
      for (let word of paragraph.split(/\s+/)) {
        while (font.widthOfTextAtSize(word, size) > width) {
          let cut = word.length - 1;
          while (cut > 1 && font.widthOfTextAtSize(word.slice(0, cut), size) > width) cut--;
          if (line) out.push(line), (line = "");
          out.push(word.slice(0, cut));
          word = word.slice(cut);
        }
        const next = line ? `${line} ${word}` : word;
        if (font.widthOfTextAtSize(next, size) > width) out.push(line), (line = word);
        else line = next;
      }
      out.push(line);
    }
    return out;
  };

  let page = doc.addPage([595, 842]);
  let y = 790;
  const need = (h: number) => {
    if (y - h < 50) (page = doc.addPage([595, 842])), (y = 790);
  };
  const green = rgb(0.04, 0.29, 0.18);
  const link = applicationLink(s);
  if (link) {
    page.drawImage(await doc.embedPng(await qrPng(link)), { x: 445, y: 702, width: 100, height: 100 });
    page.drawText("Scan to download", { x: 460, y: 694, size: 8, font, color: green });
  }
  // the photo sits on the right, under the QR code; text beside it is kept narrower
  const photo = await ceoPhoto(s, doc);
  let photoBottom = 0;
  if (photo) {
    const { width, height } = photo.scaleToFit(100, 125);
    const top = link ? 684 : 802;
    photoBottom = top - height - 16;
    page.drawImage(photo, { x: 445 + (100 - width) / 2, y: top - height, width, height });
    page.drawText("CEO Photo", { x: 473, y: photoBottom + 6, size: 8, font, color: green });
  }
  page.drawText("Pakistan Crop Protection Association", { x: 50, y, size: 16, font: bold, color: green });
  y -= 22;
  page.drawText(printable(title), { x: 50, y, size: 12, font: bold });
  y -= 16;
  if (s.data.pre_ref) {
    page.drawText(`Application reference number: ${s.data.pre_ref}`, { x: 50, y: y - 6, size: 15, font: bold, color: green });
    y -= 30;
  }
  page.drawText(`${s.data.pre_ref ? "Received" : `Reference ${s.ref} · received`} ${new Date(s.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Karachi" })} (Pakistan time)`, { x: 50, y, size: 9, font, color: rgb(0.35, 0.4, 0.37) });
  y -= 20;
  if (s.ref.split("-")[1] === "MEM") {
    for (const line of wrap(applyConfirmation, link || photo ? 380 : 495, 10)) {
      page.drawText(line, { x: 50, y, size: 10, font, color: green });
      y -= 13;
    }
  }
  y -= 10;
  if (link) y = Math.min(y, 672); // start the table below the QR code
  for (const [label, value] of linesOf(s).filter(([label]) => label !== "Application reference number")) {
    const left = wrap(label, 150, 9.5);
    const beside = doc.getPageCount() === 1 && y > photoBottom;
    const right = wrap(value, beside ? 215 : 325, 10);
    const rows = Math.max(left.length, right.length);
    need(rows * 13 + 8);
    for (let i = 0; i < rows; i++) {
      need(13);
      if (left[i]) page.drawText(left[i], { x: 50, y, size: 9.5, font: bold });
      if (right[i]) page.drawText(right[i], { x: 215, y, size: 10, font });
      y -= 13;
    }
    y -= 3;
    page.drawLine({ start: { x: 50, y: y + 6 }, end: { x: beside ? 430 : 545, y: y + 6 }, thickness: 0.5, color: rgb(0.82, 0.86, 0.84) });
    y -= 6;
  }
  return Buffer.from(await doc.save());
}

async function record(ref: string, status: "sent" | "failed" | "off", error = "") {
  const tried = status === "off" ? 0 : 1;
  await (await db()).execute({
    sql: "UPDATE submissions SET mail_status = ?, mail_error = ?, mail_attempts = mail_attempts + ?, mail_tried_at = ? WHERE ref = ?",
    args: [status, error.slice(0, 300), tried, new Date().toISOString(), ref],
  });
}

/** The PDF a visitor can download after sending a membership application, as base64. */
export async function applicationPdf(ref: string): Promise<string | undefined> {
  const s = await getSubmission(ref);
  return s ? (await pdfOf(s, subjectOf(s).split(" - ")[0])).toString("base64") : undefined;
}

/** An application carried inside its own link (used while there is no permanent database). */
function fromLink(token: string): Submission | null {
  const sealed = unseal(token);
  return sealed && { id: 0, kind: "Membership application", status: "Received", updatedAt: null, reply: "", notes: "", mailStatus: "", mailError: "", repliedAt: "", replyError: "", downloadKey: "", ...sealed };
}

/** The PDF behind an applicant's download link. */
export async function applicationFile(key: string): Promise<{ name: string; content: Buffer } | null> {
  const s = (await getByDownloadKey(key)) ?? fromLink(key);
  return s ? { name: `${referenceOf(s)}.pdf`, content: await pdfOf(s, subjectOf(s).split(" - ")[0]) } : null;
}

/** The QR code shown on the success screen, as a data URL. */
export async function applicationQr(ref: string): Promise<string | undefined> {
  const s = await getSubmission(ref);
  const link = s ? applicationLink(s) : "";
  return link ? `data:image/png;base64,${(await qrPng(link)).toString("base64")}` : undefined;
}

/** Sends one saved submission and notes the outcome on it. Never throws: the submission is already safe in the database. */
export async function mailSubmission(ref: string): Promise<boolean> {
  try {
    const config = settings();
    if (!config) {
      await record(ref, "off");
      return false;
    }
    const s = await getSubmission(ref);
    if (!s) return false;
    const subject = subjectOf(s);
    const rows = linesOf(s);
    const attachments: { filename: string; content: Buffer }[] = [{ filename: `${referenceOf(s)}.pdf`, content: await pdfOf(s, subject.split(" - ")[0]) }];
    let size = 0;
    const skipped: string[] = [];
    for (const a of attachmentsOf(s.data)) {
      const content = size + a.size <= MAX_ATTACHED ? await readPrivate(a.file) : null;
      if (!content) {
        skipped.push(a.name);
        continue;
      }
      size += a.size;
      attachments.push({ filename: a.name, content });
    }
    const text = [
      `${subject.split(" - ")[0]} received through the PCPA website.`,
      ...(s.data.pre_ref ? [] : [`Reference: ${s.ref}`]), // an application's number is already the first row
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
      "",
      skipped.length ? `Not attached (too large or missing); download from the admin panel: ${skipped.join(", ")}` : "",
    ]
      .join("\n")
      .trim();
    await nodemailer.createTransport(config.transport).sendMail({
      from: { name: "PCPA Website", address: config.from },
      to: config.to,
      cc: [config.cc, s.ref.split("-")[1] === "MEM" ? config.chief : undefined].filter(Boolean).join(", ") || undefined,
      replyTo: /^[^\s@]+@[^\s@]+$/.test(s.data.email ?? "") ? s.data.email : undefined,
      subject,
      text,
      attachments,
    });
    await record(ref, "sent");
    return true;
  } catch (error) {
    console.error("email not sent for", ref, error);
    await record(ref, "failed", error instanceof Error ? error.message : "unknown error").catch(() => {});
    return false;
  }
}

/**
 * Sends the applicant their own copy of a membership application: the PDF and the confirmation text.
 * Their uploaded files are not attached. Sent once, straight after the application; a failure is only logged,
 * so it never marks the Secretariat's email as failed.
 */
export async function mailApplicant(ref: string): Promise<boolean> {
  try {
    const config = settings();
    if (!config) return false;
    const s = await getSubmission(ref);
    const address = s?.data.email ?? "";
    if (!s || !/^[^\s@]+@[^\s@]+$/.test(address)) return false;
    const to = process.env.MAIL_TEST_TO || address;
    const title = subjectOf(s).split(" - ")[0];
    const reference = referenceOf(s);
    const link = applicationLink(s);
    const name = s.data.person || "Applicant";
    const details = linesOf(s).filter(([label]) => label !== "Application reference number" && !label.startsWith("I confirm"));
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const text = [
      `Dear ${name},`,
      "",
      "Thank you for applying for membership of the Pakistan Crop Protection Association (PCPA).",
      "",
      `Application reference number: ${reference}`,
      "",
      applyConfirmation,
      "",
      "Application summary",
      ...details.map(([label, value]) => `  ${label}: ${value}`),
      "",
      "A copy of your application is attached as a PDF for your records. Please quote your reference number whenever you contact the Secretariat.",
      ...(link ? ["", `Download your application form: ${link}`] : []),
      "",
      "Kind regards,",
      "PCPA Secretariat",
      "Pakistan Crop Protection Association",
      `${site.phone} | ${site.email}`,
    ].join("\n");
    const html = `<div style="font-family:Arial,Helvetica,sans-serif;color:#1d2b24;max-width:600px;margin:0 auto;line-height:1.55">
<div style="background:#0b4a2f;color:#fff;padding:18px 24px;border-radius:10px 10px 0 0"><div style="font-size:18px;font-weight:700">Pakistan Crop Protection Association</div><div style="font-size:13px;opacity:.85">Membership application</div></div>
<div style="border:1px solid #d6e2dc;border-top:0;padding:24px;border-radius:0 0 10px 10px">
<p style="margin-top:0">Dear ${esc(name)},</p>
<p>Thank you for applying for membership of the Pakistan Crop Protection Association (PCPA).</p>
<div style="background:#eef6f1;border-left:4px solid #0b4a2f;padding:12px 16px;margin:18px 0"><div style="font-size:12px;text-transform:uppercase;letter-spacing:.06em;color:#4b6358">Application reference number</div><div style="font-size:20px;font-weight:700;color:#0b4a2f">${esc(reference)}</div></div>
<p>${esc(applyConfirmation)}</p>
<h3 style="font-size:15px;margin:22px 0 8px;color:#0b4a2f">Application summary</h3>
<table style="border-collapse:collapse;width:100%;font-size:14px">${details.map(([label, value]) => `<tr><td style="padding:6px 10px 6px 0;border-bottom:1px solid #e4ece7;color:#4b6358;vertical-align:top;width:38%">${esc(label)}</td><td style="padding:6px 0;border-bottom:1px solid #e4ece7">${esc(value)}</td></tr>`).join("")}</table>
<p style="margin-top:20px">A copy of your application is attached as a PDF for your records. Please quote your reference number whenever you contact the Secretariat.</p>
${link ? `<p style="text-align:center;margin:20px 0"><img src="cid:application-qr" alt="QR code to download your application" width="150" height="150"><br><span style="font-size:13px;color:#4b6358">Scan to download your application form, or <a href="${esc(link)}" style="color:#0b4a2f">download it here</a>.</span></p>` : ""}
<p style="margin-bottom:0">Kind regards,<br><strong>PCPA Secretariat</strong><br>Pakistan Crop Protection Association<br><span style="color:#4b6358">${esc(site.phone)} &middot; ${esc(site.email)}</span></p>
</div></div>`;
    await nodemailer.createTransport(config.transport).sendMail({
      from: { name: "Pakistan Crop Protection Association", address: config.from },
      to,
      replyTo: config.to,
      subject: `Application received - PCPA Membership - ${reference}`,
      text,
      html,
      attachments: [{ filename: `${reference}.pdf`, content: await pdfOf(s, title) }, ...(link ? [{ filename: "application-qr.png", content: await qrPng(link), cid: "application-qr" }] : [])],
    });
    return true;
  } catch (error) {
    console.error("applicant email not sent for", ref, error);
    return false;
  }
}

/** Emails the reply written on a submission to the person who sent it. */
export async function mailReply(ref: string): Promise<{ sent: true; to: string } | { sent: false; error: string }> {
  const fail = async (error: string) => {
    await (await db()).execute({ sql: "UPDATE submissions SET reply_error = ? WHERE ref = ?", args: [error.slice(0, 300), ref] });
    return { sent: false as const, error };
  };
  try {
    const s = await getSubmission(ref);
    if (!s) return { sent: false, error: "This submission no longer exists." };
    if (!s.reply) return { sent: false, error: "Write the message first." };
    const address = senderEmail(s.data);
    if (!address) return fail("The sender gave no email address.");
    const config = settings();
    if (!config) return fail("Email is not set up on this server yet.");
    const to = process.env.MAIL_TEST_TO || address;
    await nodemailer.createTransport(config.transport).sendMail({
      from: { name: "Pakistan Crop Protection Association", address: config.from },
      to,
      replyTo: config.from,
      subject: `Your ${s.kind.toLowerCase()} ${referenceOf(s)}`,
      text: [`Reference: ${referenceOf(s)}`, `Status: ${s.status}`, "", s.reply, "", "Pakistan Crop Protection Association"].join("\n"),
    });
    await (await db()).execute({ sql: "UPDATE submissions SET replied_at = ?, reply_error = '' WHERE ref = ?", args: [new Date().toISOString(), ref] });
    return { sent: true, to };
  } catch (error) {
    console.error("reply not sent for", ref, error);
    return fail(error instanceof Error ? error.message : "unknown error");
  }
}

const MAX_ATTEMPTS = 5;
const WAIT_MS = 15 * 60 * 1000;

/**
 * Sends again the emails that failed: at most 5 tries each, at least 15 minutes apart, 5 submissions per run.
 * Runs when the admin dashboard or /api/health is opened, so an uptime monitor also keeps the queue moving.
 * Submissions received before email was set up ("off") are left for the "Send waiting emails" button.
 */
export async function retryDueEmails(): Promise<number> {
  if (!settings()) return 0;
  const client = await db();
  const due = new Date(Date.now() - WAIT_MS).toISOString();
  const rows = (await client.execute({ sql: "SELECT ref FROM submissions WHERE mail_status = 'failed' AND mail_attempts < ? AND mail_tried_at < ? ORDER BY id LIMIT 5", args: [MAX_ATTEMPTS, due] })).rows;
  let sent = 0;
  for (const r of rows) {
    // claim it first, so two requests arriving together do not both send
    const claimed = await client.execute({ sql: "UPDATE submissions SET mail_tried_at = ? WHERE ref = ? AND mail_tried_at < ?", args: [new Date().toISOString(), String(r.ref), due] });
    if (claimed.rowsAffected && (await mailSubmission(String(r.ref)))) sent++;
  }
  return sent;
}
