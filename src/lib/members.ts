export const memberStatuses = ["Active", "Lapsed", "Suspended"] as const;

/** An empty value, or a real date written YYYY-MM-DD. */
export const dateOk = (v: string) => v === "" || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v));

/** An empty value, a year (2026) or a term (2026-27). */
export const feeYearOk = (v: string) => v === "" || /^20\d\d(-\d\d)?$/.test(v);
