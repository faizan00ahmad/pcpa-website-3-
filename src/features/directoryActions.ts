"use server";

/* The HR sign-in of the Member Directory. */
import type { DirectoryEntry } from "@/content/directory";
import { memberDetails } from "@/content/directory-details";
import { photoOf } from "@/content/member-photos";
import { getMembers } from "@/lib/server/content";
import { directoryCredentialsOk } from "@/lib/server/directory-access";

export type DirectoryLoginState = { error: string; email: string; entries?: DirectoryEntry[] };

export async function directorySignIn(_prev: DirectoryLoginState, form: FormData): Promise<DirectoryLoginState> {
  const email = String(form.get("email") ?? "").slice(0, 100);
  if (!directoryCredentialsOk(email, String(form.get("password") ?? "").slice(0, 100))) return { error: "The email or password is not correct.", email };
  const members = await getMembers();
  // a portrait already on the website (committee pages) is used until the Secretariat supplies one
  const entries = members.map((m) => ({ ...m, photo: m.photo || (m.person ? photoOf(m.person, m.company) : undefined), ...memberDetails[m.no] }));
  return { error: "", email: "", entries };
}
