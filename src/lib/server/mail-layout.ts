import { offices, site } from "@/content/site";
import { logoPng } from "./logo";

/* The one design of every email the website sends: logo header, message, details table, sign-off and office footer. */

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const lines = (t: string) => esc(t).replace(/\n/g, "<br>");

/** The logo travels inside the email, so it shows without the reader having to "load pictures" from the website. */
export const logoAttachment = () => ({ filename: "pcpa-logo.png", content: logoPng, cid: "pcpa-logo", contentType: "image/png" });

export type EmailContent = {
  /** small line above the heading, for example "Membership application" */
  kicker: string;
  heading: string;
  /** paragraphs before the reference box */
  intro: string[];
  reference?: { label: string; value: string };
  /** paragraphs after the reference box */
  body?: string[];
  table?: { title: string; rows: [string, string][] };
  /** paragraphs after the table */
  after?: string[];
  /** the picture must be attached with the content id "application-qr" */
  qrLink?: string;
  signature?: string;
};

export function emailHtml(c: EmailContent): string {
  const p = (t: string) => `<p style="margin:0 0 14px">${lines(t)}</p>`;
  const row = ([label, value]: [string, string], i: number) =>
    `<tr style="background:${i % 2 ? "#ffffff" : "#f5f9f7"}"><td style="padding:9px 14px;color:#56695f;font-size:13px;vertical-align:top;width:40%">${esc(label)}</td><td style="padding:9px 14px;color:#14241c;font-size:14px;font-weight:600;vertical-align:top">${lines(value)}</td></tr>`;
  return `<!doctype html>
<html lang="en"><body style="margin:0;padding:0;background:#eef2f0">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef2f0;padding:24px 10px"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #dbe5df;border-radius:12px;font-family:'Segoe UI',Arial,Helvetica,sans-serif;color:#14241c;line-height:1.6;font-size:14px">
<tr><td style="padding:22px 28px 18px;border-bottom:4px solid #0b4a2f">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:16px"><img src="cid:pcpa-logo" alt="PCPA" width="72" height="72" style="display:block"></td>
<td><div style="font-size:19px;font-weight:700;color:#0b4a2f;line-height:1.3">${esc(site.fullName)}</div><div style="font-size:12px;color:#56695f;letter-spacing:.04em">PCPA Secretariat, Multan</div></td>
</tr></table></td></tr>
<tr><td style="padding:26px 28px 8px">
<div style="font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:#8a7130">${esc(c.kicker)}</div>
<h1 style="margin:4px 0 18px;font-size:22px;line-height:1.3;color:#0b4a2f">${esc(c.heading)}</h1>
${c.intro.map(p).join("")}
${c.reference ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:6px 0 20px;background:#eaf4ee;border-left:5px solid #0b4a2f;border-radius:6px"><tr><td style="padding:14px 18px"><div style="font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#56695f">${esc(c.reference.label)}</div><div style="font-size:24px;font-weight:700;letter-spacing:.03em;color:#0b4a2f">${esc(c.reference.value)}</div></td></tr></table>` : ""}
${(c.body ?? []).map(p).join("")}
${c.table?.rows.length ? `<div style="margin:22px 0 0;background:#0b4a2f;color:#ffffff;font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;padding:9px 14px;border-radius:6px 6px 0 0">${esc(c.table.title)}</div><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #dbe5df;border-top:0;border-collapse:collapse;margin-bottom:22px">${c.table.rows.map(row).join("")}</table>` : ""}
${(c.after ?? []).map(p).join("")}
${c.qrLink ? `<div style="text-align:center;margin:22px 0"><img src="cid:application-qr" alt="QR code to download your application" width="150" height="150" style="border:1px solid #dbe5df;border-radius:8px;padding:8px"><div style="font-size:12px;color:#56695f;margin-top:6px">Scan to download your application form</div><a href="${esc(c.qrLink)}" style="display:inline-block;margin-top:12px;background:#0b4a2f;color:#ffffff;text-decoration:none;font-weight:700;padding:11px 26px;border-radius:999px">Download application form</a></div>` : ""}
${c.signature ? `<p style="margin:22px 0 18px">Kind regards,<br><strong style="color:#0b4a2f">${esc(c.signature)}</strong><br>${esc(site.fullName)}</p>` : ""}
</td></tr>
<tr><td style="padding:18px 28px;background:#0b4a2f;color:#dcece3;font-size:12px;line-height:1.7;border-radius:0 0 11px 11px">
<strong style="color:#ffffff">${esc(site.fullName)} (PCPA)</strong><br>${esc(offices.multan.address)}<br>Phone ${esc(site.phone)} &nbsp;|&nbsp; Mobile ${esc(site.mobile)} &nbsp;|&nbsp; <a href="mailto:${esc(site.email)}" style="color:#ffffff">${esc(site.email)}</a>
</td></tr>
</table></td></tr></table></body></html>`;
}
