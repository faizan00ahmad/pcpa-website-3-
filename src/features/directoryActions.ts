"use server";

/* The HR sign-in of the Member Directory. */
import type { DirectoryEntry } from "@/content/directory";
import { memberDetails } from "@/content/directory-details";
import { getMembers } from "@/lib/server/content";
import { directoryCredentialsOk } from "@/lib/server/directory-access";

export type DirectoryLoginState = { error: string; email: string; entries?: DirectoryEntry[] };

export async function directorySignIn(_prev: DirectoryLoginState, form: FormData): Promise<DirectoryLoginState> {
  const email = String(form.get("email") ?? "").slice(0, 100);
  if (!directoryCredentialsOk(email, String(form.get("password") ?? "").slice(0, 100))) return { error: "The email or password is not correct.", email };
  const members = await getMembers();
  return { error: "", email: "", entries: members.map((m) => ({ ...m, ...memberDetails[m.no] })) };
}
