/** The real type of a file, judged by its first bytes rather than by its name. Null when it is not an accepted type. */
export function detect(bytes: Buffer, name: string): string | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return "jpg";
  if (bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return "png";
  if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (bytes.toString("ascii", 0, 4) === "%PDF") return "pdf";
  // a Word file is a ZIP that holds a "word/" folder; any other ZIP renamed to .docx is refused
  if (bytes.subarray(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04])) && name.toLowerCase().endsWith(".docx") && bytes.includes("word/")) return "docx";
  return null;
}
