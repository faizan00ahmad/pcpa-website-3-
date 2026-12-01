import { complaintStatuses, statuses as applicationStatuses } from "@/content/membership";

/** Status stages for each kind of submission. */
export function statusesFor(kind: string): readonly string[] {
  if (kind === "Membership application" || kind === "Membership renewal") return applicationStatuses;
  if (kind === "Message") return ["Received", "Resolved", "Closed"];
  if (kind === "Career application") return ["Received", "Under Review", "Shortlisted", "Closed"];
  return complaintStatuses;
}
