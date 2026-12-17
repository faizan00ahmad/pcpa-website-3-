import "server-only";
import nodemailer from "nodemailer";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { offices, site } from "@/content/site";
import { attachmentsOf } from "@/features/attachments";
import { applyConfirmation, updateChoice, updateSections, renewConfirmation } from "@/features/forms";
import { changesOf } from "../comparison";
import { senderEmail } from "../contact";
import { extraDetails, matchedMember } from "../extras";
import { applicationLink, qrPng, unseal } from "./application-link";
import { storedPdf, storePdf, storeReady } from "./application-store";
import { db } from "./db";
import { readPrivate } from "./files";
import { logoPng } from "./logo";
import { emailHtml, logoAttachment } from "./mail-layout";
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

/** The one number people quote: PCPA-C-4821 or PCPA-A-4821 for a membership application, otherwise the submission's own reference. */
const referenceOf = (s: Submission) => s.data.pre_ref || s.ref;

/** "Membership Application - Company - PCPA-C-4821" */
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

const isRenewal = (s: Submission) => s.ref.split("-")[1] === "REN";

/** Renew / Update: each changed detail, previous and new. */
const changes = (s: Submission) => (isRenewal(s) ? changesOf(s.data, updateSections.flatMap((x) => x.items), attachmentsOf(s.data).map((a) => a.name)) : []);

/** The pictures of an application, renewal or update, by the names the forms give them. */
const pictureNames: [RegExp, string][] = [
  [/^Company-logo\.(jpe?g|png)$/i, "New company logo"],
  [/^CEO-photo\.(jpe?g|png)$/i, "New CEO picture"],
  [/^Authorized-person-photo\.(jpe?g|png)$/i, "New representative picture"],
];

/** The top table of a renewal or update PDF: who it is, as the Member Directory has them. */
function renewalRows(s: Submission): [string, string][] {
  const d = s.data;
  const declaration = formFor("REN")?.fields.find((f) => f.name === "declaration")?.label ?? "";
  const rows: [string, string][] = [
    ["Request", d.request_type ?? ""],
    ["Membership Number", d.membership ?? ""],
    ["Email Given on Form", d.email ?? ""],
    ...(d.member_company
      ? ([["Company", d.member_company], ["Membership Class", d.member_class], ["City", d.member_city], ["Authorized Person", d.member_person], ["Email", d.member_email]] as [string, string][])
      : ([["Membership Class", d.membership_class], ["Member Directory", "No member found with this number. Please check it."]] as [string, string][])),
    // a renewal also carries the details the member confirmed on the form
    ["Company (on form)", d.member_company ? "" : d.company ?? ""],
    ["Authorized Person (on form)", d.person ?? ""],
    ["CEO WhatsApp Number", d.ceo_whatsapp ?? ""],
    ["PTCL Number", d.ptcl ?? ""],
    ["Address", d.address ?? ""],
    ["Other Details", d.new_other ?? ""],
    // the new pictures are shown on the page itself
    ["Documents", attachmentsOf(d).map((a) => a.name).filter((n) => !pictureNames.some(([pattern]) => pattern.test(n))).join(", ")],
    [declaration, d.declaration ?? ""],
  ];
  return rows.filter(([, value]) => value);
}

/** The filled-in fields, with the labels the visitor saw. */
function linesOf(s: Submission): [string, string][] {
  const fields = formFor(s.ref.split("-")[1])?.fields ?? [];
  const rows: [string, string][] = [];
  if (s.data.pre_ref) rows.push([isRenewal(s) ? "Request number" : "Application reference number", s.data.pre_ref]);
  const changed = changes(s);
  for (const f of fields) {
    if (f.type === "file" || f.type === "update") continue;
    const value = s.data[f.name];
    if (!value) continue;
    rows.push([f.label.replace(/\?\s*\(Renew \/ Update\)/, "?"), value]);
    if (f.name === "membership") rows.push(...matchedMember(s.data).filter(([label]) => !rows.some(([listed]) => listed === label))); // the class is already listed when the form asked for it
  }
  rows.push(...changed.map((c): [string, string] => [c.label, `Previous: ${c.previous}  →  New: ${c.next}`]));
  rows.push(...extraDetails(s.data, fields));
  const files = attachmentsOf(s.data);
  if (files.length) rows.push(["Documents", files.map((a) => a.name).join(", ")]);
  return rows;
}

/** A4 letterhead: logo and office details, the reference, the details in a table, and the photo. Characters the built-in font cannot draw are shown as "?". */
async function pdfOf(s: Submission, title: string): Promise<Buffer> {
  const doc = await PDFDocument.create();
  doc.setTitle(`${title} ${referenceOf(s)}`);
  doc.setAuthor(site.fullName);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const printable = (t: string) => t.replace(/[^\n\x20-\x7e\xa0-\xff–—‘’“”•]/g, "?");
  const wrap = (text: string, width: number, size: number, face = font) => {
    const out: string[] = [];
    for (const paragraph of printable(text).split("\n")) {
      let line = "";
      for (let word of paragraph.split(/\s+/)) {
        while (face.widthOfTextAtSize(word, size) > width) {
          let cut = word.length - 1;
          while (cut > 1 && face.widthOfTextAtSize(word.slice(0, cut), size) > width) cut--;
          if (line) out.push(line), (line = "");
          out.push(word.slice(0, cut));
          word = word.slice(cut);
        }
        const next = line ? `${line} ${word}` : word;
        if (face.widthOfTextAtSize(next, size) > width) out.push(line), (line = word);
        else line = next;
      }
      out.push(line);
    }
    return out;
  };

  const green = rgb(0.043, 0.29, 0.184);
  const gold = rgb(0.66, 0.54, 0.25);
  const ink = rgb(0.08, 0.14, 0.11);
  const grey = rgb(0.34, 0.41, 0.37);
  const pale = rgb(0.92, 0.956, 0.933);
  const stripe = rgb(0.965, 0.978, 0.971);
  const rule = rgb(0.85, 0.89, 0.87);
  const white = rgb(1, 1, 1);
  const left = 45;
  const right = 550;
  const link = applicationLink(s);
  const membership = s.ref.split("-")[1] === "MEM";

  let page = doc.addPage([595, 842]);
  let y = 0;
  const text = (t: string, x: number, at: number, size: number, face = font, color = ink) => page.drawText(printable(t), { x, y: at, size, font: face, color });

  // letterhead
  page.drawImage(await doc.embedPng(logoPng), { x: left, y: 733, width: 72, height: 72 });
  text(site.fullName, 129, 787, 15.5, bold, green);
  text("PCPA Secretariat, Multan", 129, 771, 9, bold, gold);
  text(offices.multan.address.replace("PCPA Secretariat, ", ""), 129, 757, 8.2, font, grey);
  text(`Phone ${site.phone}   |   Mobile ${site.mobile}`, 129, 745, 8.2, font, grey);
  text(site.email, 129, 733, 8.2, font, grey);
  if (link) {
    page.drawImage(await doc.embedPng(await qrPng(link)), { x: 470, y: 731, width: 80, height: 80 });
    text("Scan to download", 478, 723, 7.5, font, green);
  }
  page.drawRectangle({ x: left, y: 713, width: right - left, height: 3, color: green });
  page.drawRectangle({ x: left, y: 710.5, width: right - left, height: 1, color: gold });

  // what this is, and its number
  page.drawRectangle({ x: left, y: 650, width: right - left, height: 48, color: pale });
  page.drawRectangle({ x: left, y: 650, width: 4, height: 48, color: green });
  text(title.toUpperCase(), 60, 682, 9.5, bold, grey);
  text(referenceOf(s), 60, 659, 18, bold, green);
  const date = new Date(s.createdAt).toLocaleDateString("en-GB", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric" });
  const time = new Date(s.createdAt).toLocaleTimeString("en-GB", { timeZone: "Asia/Karachi", hour: "2-digit", minute: "2-digit" });
  const end = (t: string, at: number, size: number, face = font, color = ink) => text(t, right - 12 - face.widthOfTextAtSize(t, size), at, size, face, color);
  end("DATE RECEIVED", 682, 8, bold, grey);
  end(date, 668, 10.5, bold);
  end(`${time} (Pakistan time)`, 656, 8, font, grey);
  y = 630;
  if (membership) {
    for (const line of wrap(applyConfirmation, right - left, 10)) {
      text(line, left, y, 10, font, ink);
      y -= 14;
    }
  }
  y -= 8;

  const newPage = () => {
    page = doc.addPage([595, 842]);
    y = 790;
  };
  const bar = (label: string) => {
    if (y < 130) newPage();
    page.drawRectangle({ x: left, y: y - 16, width: right - left, height: 20, color: green });
    text(label.toUpperCase(), left + 10, y - 10, 9, bold, white);
    y -= 16;
  };

  const all = isRenewal(s) ? renewalRows(s) : linesOf(s).filter(([label]) => label !== "Application reference number");
  const declared = all.find(([label]) => label.startsWith("I confirm"));
  // the photograph is on the page itself, so its file name is not listed with the documents
  const rows = all
    .filter((r) => r !== declared)
    .map(([label, value]) => [label.replace(/ \(optional\)/i, ""), label === "Documents" ? value.split(", ").filter((n) => !/^CEO-photo\./i.test(n)).join(", ") : value] as const)
    .filter(([, value]) => value);

  bar(membership ? "Applicant details" : isRenewal(s) ? "Member (from the Member Directory)" : "Details");
  rows.forEach(([label, value], i) => {
    const names = wrap(label, 132, 9, font);
    const values = wrap(value, right - 200 - 8, 10, bold);
    const height = Math.max(names.length, values.length) * 13 + 10;
    if (y - height < 70) newPage();
    if (i % 2 === 0) page.drawRectangle({ x: left, y: y - height, width: right - left, height, color: stripe });
    names.forEach((line, n) => text(line, left + 10, y - 15 - n * 13, 9, font, grey));
    values.forEach((line, n) => text(line, 200, y - 15 - n * 13, 10, bold));
    y -= height;
    page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness: 0.5, color: rule });
  });

  const changed = changes(s);
  if (changed.length) {
    y -= 24;
    bar("Changes requested");
    // three columns: the detail, what it was, and what it is to become
    const columns = [left + 10, left + 150, left + 330];
    const widths = [128, 168, right - columns[2] - 8];
    const heading = () => {
      page.drawRectangle({ x: left, y: y - 20, width: right - left, height: 20, color: pale });
      ["Detail", "Previous", "New"].forEach((t, i) => text(t, columns[i], y - 14, 9, bold, green));
      y -= 20;
    };
    heading();
    changed.forEach((change, i) => {
      const cells = [wrap(change.label, widths[0], 9), wrap(change.previous, widths[1], 9.5), wrap(change.next, widths[2], 9.5, bold)];
      const height = Math.max(...cells.map((c) => c.length)) * 13 + 10;
      if (y - height < 70) {
        newPage();
        heading();
      }
      if (i % 2 === 0) page.drawRectangle({ x: left, y: y - height, width: right - left, height, color: stripe });
      cells.forEach((lines, column) => lines.forEach((line, n) => text(line, columns[column], y - 15 - n * 13, column === 0 ? 9 : 9.5, column === 2 ? bold : font, column === 2 ? ink : grey)));
      y -= height;
      page.drawLine({ start: { x: left, y }, end: { x: right, y }, thickness: 0.5, color: rule });
    });
  }

  if (isRenewal(s) || membership) {
    const pictures: { caption: string; image: Awaited<ReturnType<typeof doc.embedPng>> }[] = [];
    for (const [pattern, newCaption] of pictureNames) {
      const caption = membership ? "CEO photograph" : newCaption;
      const file = attachmentsOf(s.data).find((a) => pattern.test(a.name));
      const bytes = file && (await readPrivate(file.file));
      if (!bytes) continue;
      try {
        pictures.push({ caption, image: await (bytes[0] === 0x89 ? doc.embedPng(bytes) : doc.embedJpg(bytes)) });
      } catch {
        // a damaged picture must not stop the PDF
      }
    }
    if (pictures.length) {
      y -= 24;
      if (y < 210) newPage();
      bar(membership ? "Pictures" : "New pictures");
      y -= 8;
      pictures.forEach(({ caption, image }, i) => {
        const { width, height } = image.scaleToFit(120, 120);
        const x = left + i * 165;
        page.drawImage(image, { x: x + (130 - width) / 2, y: y - height - 4, width, height });
        text(caption, x + 10, y - 140, 8.5, font, grey);
      });
      y -= 146;
    }
  }

  if (declared) {
    y -= 24;
    bar("Declaration");
    y -= 8;
    for (const line of wrap(`${declared[0]} — ${declared[1]}`, right - left - 20, 9.5)) {
      text(line, left + 10, y - 10, 9.5);
      y -= 13;
    }
  }

  // the same footer on every page
  const pages = doc.getPages();
  pages.forEach((each, i) => {
    page = each;
    page.drawLine({ start: { x: left, y: 48 }, end: { x: right, y: 48 }, thickness: 1, color: green });
    text(`${site.fullName} (PCPA)`, left, 35, 8, bold, green);
    text(`Reference ${referenceOf(s)}. Please quote it in all correspondence.`, left, 24, 7.5, font, grey);
    const n = `Page ${i + 1} of ${pages.length}`;
    text(n, right - font.widthOfTextAtSize(n, 7.5), 24, 7.5, font, grey);
  });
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
  return sealed && { id: 0, kind: sealed.ref.startsWith("PCPA-REN-") ? "Membership renewal" : "Membership application", status: "Received", updatedAt: null, reply: "", notes: "", mailStatus: "", mailError: "", repliedAt: "", replyError: "", downloadKey: "", ...sealed };
}

/**
 * Saves the finished PDF for the download link. If it cannot be saved, the key is dropped, so that the QR code
 * falls back to the link that carries the details itself (no photograph) and never to a dead page.
 */
export async function publishApplication(ref: string): Promise<void> {
  if (!storeReady()) return;
  const s = await getSubmission(ref);
  if (!s?.downloadKey) return;
  try {
    await storePdf(s.downloadKey, await pdfOf(s, subjectOf(s).split(" - ")[0]));
  } catch (error) {
    console.error("application not saved for download", ref, error);
    await (await db()).execute({ sql: "UPDATE submissions SET download_key = '' WHERE ref = ?", args: [ref] }).catch(() => {});
  }
}

/** The PDF behind an applicant's download link. */
export async function applicationFile(key: string): Promise<{ name: string; content: Buffer } | null> {
  const saved = await getByDownloadKey(key);
  if (!saved) {
    const content = await storedPdf(key);
    // its number is in the document's title
    if (content) return { name: `${(await PDFDocument.load(content)).getTitle()?.match(/PCPA-(?:[CA]-\d{4}|R-[CA]-\d{3,4}(?:-\d+)?|UPDATE-\d{4,}|REN-\d{4}-\d{6})/)?.[0] ?? "PCPA-application"}.pdf`, content };
  }
  const s = saved ?? fromLink(key);
  return s ? { name: `${referenceOf(s)}.pdf`, content: await pdfOf(s, subjectOf(s).split(" - ")[0]) } : null;
}

/** The download link of a saved application, renewal or update. */
export async function applicationUrl(ref: string): Promise<string | undefined> {
  const s = await getSubmission(ref);
  return (s && applicationLink(s)) || undefined;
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
    const attachments: { filename: string; content: Buffer; cid?: string; contentType?: string }[] = [{ filename: `${referenceOf(s)}.pdf`, content: await pdfOf(s, subject.split(" - ")[0]) }];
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
    const type = subject.split(" - ")[0];
    const missed = skipped.length ? `Not attached (too large or missing); download from the admin panel: ${skipped.join(", ")}` : "";
    const text = [
      `${type} received through the PCPA website.`,
      ...(s.data.pre_ref ? [] : [`Reference: ${s.ref}`]), // an application's number is already the first row
      "",
      ...rows.map(([label, value]) => `${label}: ${value}`),
      "",
      missed,
    ]
      .join("\n")
      .trim();
    const html = emailHtml({
      kicker: "Received through the PCPA website",
      heading: type,
      intro: [`A new ${type.toLowerCase()} has been received${s.data.company ? ` from ${s.data.company}` : s.data.person ? ` from ${s.data.person}` : ""}. A PDF copy is attached.`],
      reference: { label: "Reference number", value: referenceOf(s) },
      table: { title: "Submitted details", rows: rows.filter(([label]) => label !== "Application reference number" && label !== "Request number") },
      after: missed ? [missed] : [],
    });
    await nodemailer.createTransport(config.transport).sendMail({
      from: { name: "PCPA Website", address: config.from },
      to: isRenewal(s) && config.cc ? `${config.to}, ${config.cc}` : config.to,
      cc: [isRenewal(s) ? undefined : config.cc, s.ref.split("-")[1] === "MEM" ? config.chief : undefined].filter(Boolean).join(", ") || undefined,
      replyTo: /^[^\s@]+@[^\s@]+$/.test(s.data.email ?? "") ? s.data.email : undefined,
      subject,
      text,
      html,
      attachments: [logoAttachment(), ...attachments],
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
 * Sends the applicant their own copy of a membership application, or the member theirs of a renewal or update
 * (to the address in the Member Directory, not to one typed on the form): the PDF and the confirmation text.
 * Their uploaded files are not attached. Sent once, straight after the request; a failure is only logged,
 * so it never marks the Secretariat's email as failed.
 */
export async function mailApplicant(ref: string): Promise<boolean> {
  try {
    const config = settings();
    if (!config) return false;
    const s = await getSubmission(ref);
    if (!s) return false;
    const renewal = isRenewal(s);
    const address = s.data.email ?? "";
    // for a renewal or update the member's own address in the directory gets a blind copy too, so a request typed
    // by someone else under their number does not pass unnoticed. An entry can hold a note beside the address.
    const listed = renewal ? (s.data.member_email?.match(/[^\s@,;/<>()]+@[^\s@,;/<>()]+\.[^\s@,;/<>()]+/)?.[0] ?? "") : "";
    if (!/^[^\s@]+@[^\s@]+$/.test(address)) return false;
    const to = process.env.MAIL_TEST_TO || address;
    const title = subjectOf(s).split(" - ")[0];
    const reference = referenceOf(s);
    const link = applicationLink(s);
    const name = (renewal ? s.data.member_person : s.data.person) || (renewal ? "Member" : "Applicant");
    const updating = s.data.request_type === updateChoice;
    const words = renewal
      ? {
          kicker: title,
          heading: "We have received your request",
          thanks: `A ${title.toLowerCase()} request has been submitted to the Pakistan Crop Protection Association (PCPA) for membership number ${s.data.membership}.`,
          label: "Request number",
          confirmation: `${renewConfirmation} If you did not make this request, please tell the Secretariat.`,
          summary: updating ? "Changes requested" : "Request summary",
          keep: "A copy of your request is attached as a PDF for your records. Please quote your request number whenever you contact the Secretariat.",
          download: "Download your request",
          subject: `Request received - PCPA ${title} - ${reference}`,
        }
      : {
          kicker: "Membership application",
          heading: "We have received your application",
          thanks: "Thank you for applying for membership of the Pakistan Crop Protection Association (PCPA).",
          label: "Application reference number",
          confirmation: applyConfirmation,
          summary: "Application summary",
          keep: "A copy of your application is attached as a PDF for your records. Please quote your reference number whenever you contact the Secretariat.",
          download: "Download your application form",
          subject: `Application received - PCPA Membership - ${reference}`,
        };
    const changed = changes(s).map((c): [string, string] => [c.label, `Previous: ${c.previous}  →  New: ${c.next}`]);
    const details: [string, string][] = renewal
      ? ([["Request", s.data.request_type], ["Membership Number", s.data.membership], ["Company", s.data.member_company ?? ""], ...changed, ["Other Details", s.data.new_other ?? ""]] as [string, string][]).filter(([, value]) => value)
      : linesOf(s).filter(([label]) => label !== "Application reference number" && !label.startsWith("I confirm"));
    const text = [
      `Dear ${name},`,
      "",
      words.thanks,
      "",
      `${words.label}: ${reference}`,
      "",
      words.confirmation,
      "",
      words.summary,
      ...details.map(([label, value]) => `  ${label}: ${value}`),
      "",
      words.keep,
      ...(link ? ["", `${words.download}: ${link}`] : []),
      "",
      "Kind regards,",
      "PCPA Secretariat",
      "Pakistan Crop Protection Association",
      `${site.phone} | ${site.email}`,
    ].join("\n");
    const html = emailHtml({
      kicker: words.kicker,
      heading: words.heading,
      intro: [`Dear ${name},`, words.thanks],
      reference: { label: words.label, value: reference },
      body: [words.confirmation],
      table: { title: words.summary, rows: details.filter(([label]) => label !== "Documents") },
      after: [words.keep],
      qrLink: link || undefined,
      signature: "PCPA Secretariat",
    });
    await nodemailer.createTransport(config.transport).sendMail({
      from: { name: "Pakistan Crop Protection Association", address: config.from },
      to,
      // never under MAIL_TEST_TO: a test copy of the site writes to the test address only
      bcc: !process.env.MAIL_TEST_TO && listed && listed.toLowerCase() !== address.toLowerCase() ? listed : undefined,
      replyTo: config.to,
      subject: words.subject,
      text,
      html,
      attachments: [logoAttachment(), { filename: `${reference}.pdf`, content: await pdfOf(s, title) }, ...(link ? [{ filename: "application-qr.png", content: await qrPng(link), cid: "application-qr" }] : [])],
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
      html: emailHtml({
        kicker: s.kind,
        heading: "A message from the PCPA Secretariat",
        intro: [],
        reference: { label: "Reference number", value: referenceOf(s) },
        body: [`Status: ${s.status}`, s.reply],
        signature: "PCPA Secretariat",
      }),
      attachments: [logoAttachment()],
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
