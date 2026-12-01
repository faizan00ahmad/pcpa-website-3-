import { statSync } from "node:fs";
import path from "node:path";
import { formatSize } from "./util";
import type { DocItem } from "@/content/documents";
import { uploadsDir } from "./server/files";

/** Server-side: attach real file sizes (read from /public, or from the uploads folder) to the document list. */
export function withSizes(docs: DocItem[]) {
  return docs.map((d) => {
    let size = "";
    try {
      const file = d.file.startsWith("/media/") ? path.join(uploadsDir(), d.file.slice("/media/".length)) : path.join(process.cwd(), "public", d.file);
      size = formatSize(statSync(file).size);
    } catch {}
    return { ...d, size };
  });
}
