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
