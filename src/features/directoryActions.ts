"use server";

/* The HR sign-in of the Member Directory. */
import { redirect } from "next/navigation";
import { directoryCredentialsOk, grantDirectoryAccess, revokeDirectoryAccess } from "@/lib/server/directory-access";

export type DirectoryLoginState = { error: string; email: string };

export async function directorySignIn(_prev: DirectoryLoginState, form: FormData): Promise<DirectoryLoginState> {
  const email = String(form.get("email") ?? "").slice(0, 100);
  if (!directoryCredentialsOk(email, String(form.get("password") ?? "").slice(0, 100))) return { error: "The email or password is not correct.", email };
  await grantDirectoryAccess();
  redirect("/membership/directory");
}

export async function directorySignOut() {
  await revokeDirectoryAccess();
  redirect("/membership/directory");
}
