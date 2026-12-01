"use server";

import { redirect } from "next/navigation";
import { signIn, signOut } from "@/lib/server/auth";

export async function loginAction(_prev: { error: string; email: string }, form: FormData) {
  const email = String(form.get("email") ?? "");
  const result = await signIn(email, String(form.get("password") ?? ""));
  if (result) return { error: result.error, email };
  redirect("/admin");
}

export async function logoutAction() {
  await signOut();
  redirect("/admin/login");
}
