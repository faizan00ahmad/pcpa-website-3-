import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { adminConfigured, isAdmin } from "@/lib/server/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Admin sign in" };

export default async function AdminLoginPage() {
  if (await isAdmin("any")) redirect("/admin");
  return (
    <div className="adm adm-center">
      {adminConfigured() ? (
        <LoginForm />
      ) : (
        <div className="adm-card adm-login">
          <h1>PCPA Admin</h1>
          <p className="adm-error">
            Admin login is not set up yet. Run <code>npm run set-admin</code>, or add ADMIN_EMAIL, ADMIN_PASSWORD_HASH and SESSION_SECRET to the server settings.
          </p>
        </div>
      )}
    </div>
  );
}
