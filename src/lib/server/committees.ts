import "server-only";
import { defaultCommittees, defaultExecutive, type CommitteesData, type ExecutiveData } from "@/lib/committees";
import { getBlock } from "./blocks";

export const COMMITTEES_KEY = "committees";
export const EXECUTIVE_KEY = "executiveCommittee";

/** Committees, coordinators and portraits. Uses src/content until someone saves them in the admin panel. */
export async function getCommittees(): Promise<CommitteesData> {
  return { ...defaultCommittees, ...(await getBlock<Partial<CommitteesData>>(COMMITTEES_KEY, {})) };
}

export async function getExecutive(): Promise<ExecutiveData> {
  return { ...defaultExecutive, ...(await getBlock<Partial<ExecutiveData>>(EXECUTIVE_KEY, {})) };
}
