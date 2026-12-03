import assert from "node:assert/strict";
import { test } from "node:test";
import { attachmentError, attachmentsOf, maxFiles, maxTotal } from "../src/features/attachments";
import { contactMatches } from "../src/lib/contact";
import { parseCsv } from "../src/lib/server/csv";
import { detect } from "../src/lib/filetype";

test("contactMatches: email, 0300 and +92 forms of the same mobile", () => {
  const data = { email: "Ali@Example.com", mobile: "0300-1234567" };
  assert.ok(contactMatches(data, "ali@example.com"));
  assert.ok(contactMatches(data, "+92 300 1234567"));
  assert.ok(contactMatches(data, "03001234567"));
  assert.ok(!contactMatches(data, "someone@else.com"));
  assert.ok(!contactMatches(data, "0300-7654321"));
  assert.ok(!contactMatches(data, ""));
});

test("contactMatches: only two guesses per request", () => {
  const data = { email: "a@b.com" };
  assert.ok(!contactMatches(data, "x@y.com z@y.com a@b.com"));
});

test("detect: the real type decides, not the name", () => {
  assert.equal(detect(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0]), "x.png"), "jpg");
  assert.equal(detect(Buffer.from("%PDF-1.7 …"), "x.pdf"), "pdf");
  assert.equal(detect(Buffer.from("MZ executable"), "virus.pdf"), null);
  const zipOnly = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("other/file.txt")]);
  assert.equal(detect(zipOnly, "x.docx"), null);
  const word = Buffer.concat([Buffer.from([0x50, 0x4b, 0x03, 0x04]), Buffer.from("[Content_Types].xml word/document.xml")]);
  assert.equal(detect(word, "cv.docx"), "docx");
  assert.equal(detect(word, "cv.zip"), null);
});

test("attachmentError: file count and total size", () => {
  assert.equal(attachmentError([{ size: 1 }]), "");
  assert.notEqual(attachmentError(Array.from({ length: maxFiles + 1 }, () => ({ size: 1 }))), "");
  assert.notEqual(attachmentError([{ size: maxTotal + 1 }]), "");
});

test("attachmentsOf: bad data gives an empty list", () => {
  assert.deepEqual(attachmentsOf({}), []);
  assert.deepEqual(attachmentsOf({ attachments: "not json" }), []);
  assert.deepEqual(attachmentsOf({ attachments: '{"a":1}' }), []);
});

test("parseCsv: quotes, semicolons and the protective quote mark", () => {
  assert.deepEqual(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n'), [["a", "b"], ["x, y", 'say "hi"']]);
  assert.deepEqual(parseCsv("a;b\n1;2"), [["a", "b"], ["1", "2"]]);
  assert.deepEqual(parseCsv("a\n'=SUM(1)"), [["a"], ["=SUM(1)"]]);
});

import { extraDetails } from "../src/lib/extras";

test("extraDetails: shows saved values the form no longer asks for", () => {
  const data = { company: "A", old_field: "kept", attachments: "[]", contact: "x", empty: "" };
  assert.deepEqual(extraDetails(data, [{ name: "company" }]), [["Old field", "kept"]]);
});

test("dates: showDate and isoOf round-trip, bad input gives empty text", async () => {
  const { showDate, isoOf } = await import("../src/lib/dates");
  assert.equal(showDate("2026-10-03"), "3 Oct 2026");
  assert.equal(isoOf("3 Oct 2026"), "2026-10-03");
  assert.equal(isoOf(showDate("2026-09-24")), "2026-09-24");
  assert.equal(showDate("nonsense"), "");
  assert.equal(isoOf(""), "");
});

test("checkSettings: the website content passes, bad entries are refused", async () => {
  const { checkSettings, defaultSettings, tel } = await import("../src/lib/settings");
  assert.equal(checkSettings(defaultSettings), null);
  assert.match(checkSettings({ ...defaultSettings, email: "a@b.com?bcc=x@y.com" }) ?? "", /email/);
  assert.match(checkSettings({ ...defaultSettings, socials: { Facebook: "javascript:alert(1)", Instagram: "" } }) ?? "", /Facebook/);
  const { multan, lahore } = defaultSettings.offices;
  assert.match(checkSettings({ ...defaultSettings, offices: { lahore, multan: { ...multan, geo: { lat: NaN, lon: 71 } } } }) ?? "", /map position/);
  assert.equal(tel("+92 (61) 651-4174"), "tel:+92616514174");
});

test("imageSize reads PNG and JPEG headers, null for junk", async () => {
  const { imageSize } = await import("../src/lib/filetype");
  const png = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47]).copy(png);
  png.writeUInt32BE(640, 16);
  png.writeUInt32BE(480, 20);
  assert.deepEqual(imageSize(png), { w: 640, h: 480 });
  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xc0, 0x00, 0x11, 0x08, 0x01, 0xe0, 0x02, 0x80, 0x03, 0, 0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(imageSize(jpg), { w: 640, h: 480 });
  assert.equal(imageSize(Buffer.from("junk")), null);
});
