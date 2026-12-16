import assert from "node:assert/strict";
import { mkdtemp, open, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { attachmentError, attachmentsOf, maxFiles, maxTotal } from "../src/features/attachments";
import { changesOf, renewalNo, updateNo } from "../src/lib/comparison";
import { senderEmail } from "../src/lib/contact";
import { contactMatches } from "../src/lib/contact";
import { detect } from "../src/lib/filetype";
import { memberFrom } from "../src/lib/memberfrom";
import { dateOk, feeYearOk } from "../src/lib/members";
import { byOrder } from "../src/lib/order";
import { hashPassword, passwordMatches, passwordProblem, temporaryPassword } from "../src/lib/password";
import { can } from "../src/lib/roles";
import { parseCsv } from "../src/lib/server/csv";
import { unzip } from "../src/lib/unzip";
import { zip } from "../src/lib/zip";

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

test("committee and executive lines: format and parse give the same list back", async () => {
  const c = await import("../src/lib/committees");
  assert.equal(c.checkCommittees(c.defaultCommittees), null);
  assert.equal(c.checkExecutive(c.defaultExecutive), null);
  for (const com of c.defaultCommittees.committees) assert.deepEqual(c.parsePeople(c.formatPeople(com.members)), JSON.parse(JSON.stringify(com.members)));
  // a Regional Coordinator's mobile number survives the editor, with or without a city, and may be left out
  const regional = [{ name: "A", company: "B", mobile: "0300-0000000" }, { name: "C", company: "D", area: "Multan" }];
  assert.deepEqual(c.parsePeople(c.formatPeople(regional)), regional);
  // a coordinator may have a region and a title but no company
  assert.deepEqual(c.parsePeople(c.formatPeople(c.defaultCommittees.regional)).map((m) => ({ ...m })), c.defaultCommittees.regional.map((m) => ({ ...m })));
  assert.match(c.checkCommittees({ ...c.defaultCommittees, regional: [{ name: "Only a name", company: "" }] }) ?? "", /company or a region/);
  assert.deepEqual(c.parseExecutive(c.formatExecutive(c.defaultExecutive.corporate), "Corporate"), c.defaultExecutive.corporate);
  assert.match(c.checkExecutive({ ...c.defaultExecutive, corporate: c.parseExecutive("778 | Only a name", "Corporate") }) ?? "", /membership number/);
});

test("page text: every field survives the editor unchanged, bad lines are refused", async () => {
  const p = await import("../src/lib/pages");
  assert.equal(p.checkPages(p.defaultPages), null);
  for (const f of p.fields) assert.deepEqual(p.parse(f.kind, p.format(f.kind, p.defaultPages[f.key]), p.defaultPages[f.key]), p.defaultPages[f.key], f.key);
  assert.match(p.checkPages({ ...p.defaultPages, objectives: [{ title: "No text", text: "" }] }) ?? "", /both parts/);
});

test("online meeting links disappear after the meeting day", async () => {
  const { withoutPastLinks, termLabel } = await import("../src/lib/dates");
  const now = new Date("2026-10-03T10:00:00+05:00");
  const out = withoutPastLinks([{ date: "2 Oct 2026", online: "x" }, { date: "3 Oct 2026", online: "y" }, { date: "To be announced", online: "z" }], now);
  assert.deepEqual(out.map((m) => m.online), [undefined, "y", "z"]);
  assert.equal(termLabel({ from: 2026, to: 2028 }), "2026-28");
});

test("zip: standard checksum and end record", async () => {
  const { crc32, zip } = await import("../src/lib/zip");
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
  const parts: Uint8Array[] = [];
  for await (const part of zip([{ name: "a.txt", read: async () => Buffer.from("hello") }])) parts.push(part);
  const all = Buffer.concat(parts);
  assert.equal(all.readUInt32LE(0), 0x04034b50);
  assert.equal(all.readUInt32LE(all.length - 22), 0x06054b50);
  assert.equal(all.readUInt32LE(all.readUInt32LE(all.length - 6)), 0x02014b50);
});

test("roles open only their own part of the panel", () => {
  assert.ok(can("owner", "owner") && can("owner", "content") && can("owner", "office"));
  assert.ok(can("editor", "content") && !can("editor", "office") && !can("editor", "owner"));
  assert.ok(can("office", "office") && !can("office", "content") && !can("office", "owner"));
});

test("passwords are stored as hashes and weak ones refused", () => {
  const hash = hashPassword("a long enough one");
  assert.ok(!hash.includes("long"));
  assert.ok(passwordMatches("a long enough one", hash));
  assert.ok(!passwordMatches("another one here", hash));
  assert.ok(passwordProblem("short") && passwordProblem("aaaaaaaaaaaa") && passwordProblem("me@example.com", "me@example.com"));
  assert.equal(passwordProblem(temporaryPassword()), null);
});

test("an application fills in the member form, new details first", () => {
  assert.deepEqual(memberFrom({ membership_class: "Associate", company: "Old Co", email: "a@old.pk", new_company: "New Co", membership: "pcpa-a-7" }), { no: "PCPA-A-7", cls: "Associate", company: "New Co", email: "a@old.pk" });
});

test("only one safe address is taken for a reply", () => {
  assert.equal(senderEmail({ email: "a@b.pk" }), "a@b.pk");
  assert.equal(senderEmail({ contact: "0300-1234567 / c@d.com" }), "c@d.com");
  assert.equal(senderEmail({ email: "a@b.pk,x@y.pk" }), "");
  assert.equal(senderEmail({ email: "none" }), "");
});

test("a changed position moves a photo", () => {
  const list = (orders: number[]) => byOrder(orders.map((order, at) => ({ item: "abc"[at], order, at }))).join("");
  assert.equal(list([1, 2, 3]), "abc");
  assert.equal(list([1, 2, 1]), "cab");
  assert.equal(list([3, 2, 3]), "bca");
});

test("member dates and fee years are checked", () => {
  assert.ok(dateOk("") && dateOk("2026-02-28") && !dateOk("2026-02-30") && !dateOk("28/02/2026"));
  assert.ok(feeYearOk("2026") && feeYearOk("2026-27") && !feeYearOk("26"));
});

test("a backup can be read back, and a damaged one is refused", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "pcpa-test-"));
  const file = path.join(dir, "a.zip");
  const parts: Uint8Array[] = [];
  for await (const p of zip([{ name: "pcpa.db", read: async () => Buffer.from("database") }, { name: "uploads/docs/x.pdf", read: async () => Buffer.from("file") }])) parts.push(p);
  const whole = Buffer.concat(parts);
  const read = async (bytes: Buffer) => {
    await writeFile(file, bytes);
    const handle = await open(file, "r");
    try {
      return await Promise.all((await unzip(handle)).map(async (e) => [e.name, String(await e.read())]));
    } finally {
      await handle.close();
    }
  };
  assert.deepEqual(await read(whole), [["pcpa.db", "database"], ["uploads/docs/x.pdf", "file"]]);
  const damaged = Buffer.from(whole);
  damaged[damaged.indexOf("database")] = 0x44;
  await assert.rejects(read(damaged));
  await assert.rejects(read(whole.subarray(0, whole.length - 5)));
  await rm(dir, { recursive: true, force: true });
});

test("changesOf: previous comes from the directory where it has the detail, otherwise from what was stated", () => {
  const items = [
    { name: "up_company", label: "Company Name" },
    { name: "up_ptcl", label: "Company PTCL Number" },
    { name: "up_rep_picture", label: "Picture", kind: "photo", fileName: "Authorized-person-photo" },
    { name: "up_ceo_name", label: "CEO Name" },
  ];
  const data = { member_company: "Real Co", up_company: "Existing: Old Co | Change To: New Co", up_ptcl: "Existing: Not available / N/A | Change To: 061-1", member_photo: "Yes" };
  assert.deepEqual(changesOf(data, items, ["Authorized-person-photo.jpg"]), [
    { label: "Company Name", previous: "Real Co (member stated: Old Co)", next: "New Co" },
    { label: "Company PTCL Number", previous: "Not available", next: "061-1" },
    { label: "Picture", previous: "Photograph on file in the directory", next: "New picture attached (Authorized-person-photo.jpg)" },
  ]);
});

test("request numbers: a renewal carries the member's number, updates are numbered in order", () => {
  assert.equal(renewalNo("PCPA-C-094"), "PCPA-R-C-094");
  assert.equal(renewalNo("PCPA-A-1284", 2), "PCPA-R-A-1284-2");
  assert.equal(renewalNo("PCPA-C-"), "");
  assert.equal(updateNo(1), "PCPA-UPDATE-0001");
  assert.equal(updateNo(12345), "PCPA-UPDATE-12345");
});
