import { readFile } from "node:fs/promises";
import path from "node:path";
import { folders, namePattern, types, uploadsDir, type Folder } from "@/lib/server/files";

/** Serves the files uploaded in the admin panel. Only names the panel itself generates are accepted. */
export async function GET(_request: Request, { params }: { params: Promise<{ folder: string; name: string }> }) {
  const { folder, name } = await params;
  if (!folders.includes(folder as Folder) || !namePattern.test(name)) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(path.join(uploadsDir(), folder, name));
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": types[name.split(".")[1]],
        "Content-Length": String(bytes.length),
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
