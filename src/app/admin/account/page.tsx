import type { Metadata } from "next";
import { MIN_PASSWORD } from "@/lib/password";
import { roleNames } from "@/lib/roles";
import { requireAdmin } from "@/lib/server/auth";
import { ActionForm } from "../ActionForm";
import { AdminShell } from "../AdminShell";
import { changePassword } from "./actions";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const me = await requireAdmin("any");
  return (
    <AdminShell current="/admin/account">
      <h1>My account</h1>
      <p className="adm-muted">
        {me.email} · {roleNames[me.role]}
      </p>
      <div className="adm-card adm-narrow">
        <h2>Change password</h2>
        <ActionForm action={changePassword} submit="Change password">
          <label htmlFor="current">Current password</label>
          <input id="current" name="current" type="password" autoComplete="current-password" required />
          <label htmlFor="next">New password (at least {MIN_PASSWORD} characters)</label>
          <input id="next" name="next" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required />
          <label htmlFor="again">New password again</label>
          <input id="again" name="again" type="password" autoComplete="new-password" minLength={MIN_PASSWORD} required />
        </ActionForm>
        {me.id === 0 && <p className="adm-muted">If the owner password is forgotten, run set-admin on the server again: the new one replaces the password changed here.</p>}
      </div>
    </AdminShell>
  );
}
