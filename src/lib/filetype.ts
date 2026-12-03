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

/** Width and height of a JPG, PNG or WebP picture, read from its header. Null when it cannot be read. */
export function imageSize(bytes: Buffer): { w: number; h: number } | null {
  try {
    if (bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return { w: bytes.readUInt32BE(16), h: bytes.readUInt32BE(20) };
    if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
      const kind = bytes.toString("ascii", 12, 16);
      if (kind === "VP8X") return { w: 1 + bytes.readUIntLE(24, 3), h: 1 + bytes.readUIntLE(27, 3) };
      if (kind === "VP8L") {
        const v = bytes.readUInt32LE(21);
        return { w: 1 + (v & 0x3fff), h: 1 + ((v >> 14) & 0x3fff) };
      }
      if (kind === "VP8 ") return { w: bytes.readUInt16LE(26) & 0x3fff, h: bytes.readUInt16LE(28) & 0x3fff };
    }
    if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) {
      let i = 2;
      while (i + 9 < bytes.length) {
        if (bytes[i] !== 0xff) return null;
        const marker = bytes[i + 1];
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { w: bytes.readUInt16BE(i + 7), h: bytes.readUInt16BE(i + 5) };
        i += 2 + bytes.readUInt16BE(i + 2);
      }
    }
  } catch {
    /* fall through */
  }
  return null;
}
