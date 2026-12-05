import type { FileHandle } from "node:fs/promises";
import { crc32 } from "./zip";

/*
 * Reads the archives written by zip.ts (files stored without compression). Anything else is refused, so an
 * archive that was repacked by another program is reported instead of being half read.
 */
export type StoredFile = { name: string; read: () => Promise<Buffer> };

const bad = () => new Error("This is not a backup made by this website, or the file is damaged.");

async function bytes(file: FileHandle, at: number, length: number): Promise<Buffer> {
  const out = Buffer.alloc(length);
  const { bytesRead } = await file.read(out, 0, length, at);
  if (bytesRead !== length) throw bad();
  return out;
}

export async function unzip(file: FileHandle): Promise<StoredFile[]> {
  const { size } = await file.stat();
  if (size < 22) throw bad();
  // the closing record is at the very end: zip.ts writes no comment
  const end = await bytes(file, size - 22, 22);
  if (end.readUInt32LE(0) !== 0x06054b50) throw bad();
  const count = end.readUInt16LE(10);
  const length = end.readUInt32LE(12);
  const start = end.readUInt32LE(16);
  if (start + length > size - 22) throw bad();
  const directory = await bytes(file, start, length);

  const out: StoredFile[] = [];
  let at = 0;
  for (let i = 0; i < count; i++) {
    if (at + 46 > directory.length || directory.readUInt32LE(at) !== 0x02014b50) throw bad();
    const method = directory.readUInt16LE(at + 10);
    const crc = directory.readUInt32LE(at + 16);
    const stored = directory.readUInt32LE(at + 20);
    const nameLength = directory.readUInt16LE(at + 28);
    const skip = directory.readUInt16LE(at + 30) + directory.readUInt16LE(at + 32);
    const offset = directory.readUInt32LE(at + 42);
    const name = directory.subarray(at + 46, at + 46 + nameLength).toString("utf8");
    if (method !== 0 || offset + 30 > start) throw bad();
    out.push({
      name,
      read: async () => {
        const head = await bytes(file, offset, 30);
        if (head.readUInt32LE(0) !== 0x04034b50) throw bad();
        const from = offset + 30 + head.readUInt16LE(26) + head.readUInt16LE(28);
        if (from + stored > start) throw bad();
        const data = await bytes(file, from, stored);
        if (crc32(data) !== crc) throw bad();
        return data;
      },
    });
    at += 46 + nameLength + skip;
  }
  return out;
}
