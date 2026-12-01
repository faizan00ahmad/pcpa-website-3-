/** Quotes a cell; text that Excel would run as a formula is prefixed so it stays text. */
const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;

/** A CSV file that Excel opens correctly (UTF-8 with its marker). */
export function csvResponse(rows: string[][], name: string) {
  return new Response(`﻿${rows.map((r) => r.map(cell).join(",")).join("\r\n")}`, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

/** Reads CSV text (quoted cells, commas or semicolons as Excel saves them). */
export function parseCsv(text: string): string[][] {
  const source = text.replace(/^﻿/, "");
  const header = source.split(/\r?\n/, 1)[0];
  const sep = header.split(";").length > header.split(",").length ? ";" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') value += c;
      else if (source[i + 1] === '"') value += source[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === sep) {
      row.push(value);
      value = "";
    } else if (c === "\n") {
      rows.push([...row, value]);
      row = [];
      value = "";
    } else if (c !== "\r") value += c;
  }
  if (value || row.length) rows.push([...row, value]);
  // remove the protective quote mark added on export
  return rows.filter((r) => r.some((v) => v.trim())).map((r) => r.map((v) => v.trim().replace(/^'(?=[=+\-@])/, "")));
}
