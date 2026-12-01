/* Limits for documents attached to a website form (checked in the browser and again on the server). */
export const maxFiles = 5;
export const maxTotal = 20 * 1024 * 1024;
export const accept = ".pdf,.docx,.jpg,.jpeg,.png,.webp";

export type Attachment = { file: string; name: string; size: number };

export function attachmentError(files: { size: number }[]): string {
  if (files.length > maxFiles) return `Attach at most ${maxFiles} files.`;
  if (files.reduce((n, f) => n + f.size, 0) > maxTotal) return "The attached files are larger than 20 MB in total.";
  return "";
}

/** The attachments saved with a submission (stored as text in its data). */
export function attachmentsOf(data: Record<string, string>): Attachment[] {
  try {
    const list = JSON.parse(data.attachments || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}
