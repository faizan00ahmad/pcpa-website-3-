/* A very small ZIP writer (files stored without compression: pictures and PDFs are compressed already). */

const table = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export type ZipEntry = { name: string; read: () => Promise<Uint8Array> };

const LIMIT = 0xffffffff;

/** Yields the archive piece by piece, reading one file at a time so memory stays small. */
export async function* zip(entries: ZipEntry[], now = new Date()): AsyncGenerator<Uint8Array> {
  if (entries.length > 0xffff) throw new Error("Too many files for one backup.");
  const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  const directory: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const data = await entry.read();
    const name = Buffer.from(entry.name, "utf8");
    const crc = crc32(data);
    if (offset + data.length > LIMIT - 1_000_000) throw new Error("The backup is larger than 4 GB. Copy the data folder on the server instead.");
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(0x0800, 6); // names are UTF-8
    head.writeUInt16LE(time, 10);
    head.writeUInt16LE(date, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(data.length, 18);
    head.writeUInt32LE(data.length, 22);
    head.writeUInt16LE(name.length, 26);
    const record = Buffer.alloc(46);
    record.writeUInt32LE(0x02014b50, 0);
    record.writeUInt16LE(20, 4);
    head.copy(record, 6, 4, 30);
    record.writeUInt32LE(offset, 42);
    directory.push(Buffer.concat([record, name]));
    yield Buffer.concat([head, name]);
    yield data;
    offset += head.length + name.length + data.length;
  }
  const central = Buffer.concat(directory);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  yield Buffer.concat([central, end]);
}
