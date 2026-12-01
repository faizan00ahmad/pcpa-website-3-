/** Pages that can show documents, besides the Download Centre (which lists them all). */
export const places = [
  { key: "membership", label: "Membership – overview" },
  { key: "membership-apply", label: "Membership – apply" },
  { key: "membership-procedure", label: "Membership – procedure" },
  { key: "membership-directory", label: "Membership – member directory" },
  { key: "membership-renew", label: "Membership – renew" },
  { key: "cabinet", label: "Leadership – cabinet" },
  { key: "committees", label: "Leadership – committees" },
  { key: "governance", label: "About – governance" },
  { key: "meetings", label: "Meetings" },
  { key: "elections", label: "Elections" },
] as const;

/** Where the documents that came with the website are shown. */
export const initialPlaces: Record<string, string[]> = {
  "DL-032": ["membership", "membership-apply", "membership-procedure", "membership-renew"],
  "DL-033": ["membership", "membership-apply", "membership-procedure", "membership-renew"],
  "DL-035": ["membership-apply", "membership-procedure", "membership-renew"],
  "DL-034": ["membership-procedure"],
  "DL-037": ["membership-procedure", "committees"],
  "DL-038": ["governance"],
  "DL-041": ["cabinet"],
  "DL-007": ["membership-directory"],
  "DL-008": ["membership-directory"],
  ...Object.fromEntries(["DL-042", "DL-043", "DL-044", "DL-045", "DL-046", "DL-047", "DL-048", "DL-049"].map((id) => [id, ["committees"]])),
};
