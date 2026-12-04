/* The admin editors write lists as one entry per line, with the parts separated by "|". */

export const rows = (text: string): string[][] =>
  text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split("|").map((p) => p.trim()));

/** Splits on the first "|" only, so the second part may contain the character. */
export const pairs = (text: string): [string, string][] => rows(text).map(([first, ...rest]) => [first, rest.join(" | ")]);

export const lines = (text: string): string[] => text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

export const paragraphs = (text: string): string[] => text.split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s*\r?\n\s*/g, " ").trim()).filter(Boolean);

export const join = (parts: (string | undefined)[]) => {
  const out = parts.map((p) => p ?? "");
  while (out.length && !out[out.length - 1]) out.pop();
  return out.join(" | ");
};
