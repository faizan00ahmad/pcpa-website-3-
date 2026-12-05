"use server";

/* Public server actions of the Member Portal. Each checks the member itself. */
import { redirect } from "next/navigation";
import { memberChangePassword, memberSignIn, memberSignOut } from "@/lib/server/portal";

export type PortalState = { error: string; message: string; number: string };

export async function portalSignIn(_prev: PortalState, form: FormData): Promise<PortalState> {
  const number = String(form.get("number") ?? "").slice(0, 30);
  const error = await memberSignIn(number, String(form.get("password") ?? "").slice(0, 200));
  if (error) return { error, message: "", number };
  redirect("/portal");
}

export async function portalPassword(_prev: PortalState, form: FormData): Promise<PortalState> {
  const next = String(form.get("next") ?? "");
  const error = next !== String(form.get("again") ?? "") ? "The two new passwords are not the same." : await memberChangePassword(String(form.get("current") ?? ""), next.slice(0, 201));
  return { error: error ?? "", message: error ? "" : "Password changed.", number: "" };
}

export async function portalSignOut() {
  await memberSignOut();
  redirect("/portal");
}
