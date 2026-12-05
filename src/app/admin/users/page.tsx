import type { Metadata } from "next";
import { MIN_PASSWORD } from "@/lib/password";
import { roleNames, roles } from "@/lib/roles";
import { requireAdmin } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { ActionForm } from "../ActionForm";
import { AdminShell } from "../AdminShell";
import { addUser, deleteUser, resetUserPassword, updateUser } from "./actions";

export const metadata: Metadata = { title: "Accounts" };

function RoleSelect({ id, value }: { id: string; value: string }) {
  return (
    <>
      <label htmlFor={id}>Role</label>
      <select id={id} name="role" defaultValue={value}>
        {roles.map((r) => (
          <option key={r} value={r}>
            {roleNames[r]}
          </option>
        ))}
      </select>
    </>
  );
}

export default async function UsersPage() {
  const me = await requireAdmin("owner");
  const users = (await (await db()).execute("SELECT id, email, name, role, active FROM users ORDER BY name")).rows;
  return (
    <AdminShell current="/admin/users">
      <h1>Accounts</h1>
      <p className="adm-muted">
        People who can sign in to this panel. An editor manages news, documents, pages, committees and the gallery. Office staff handle website submissions and the member list. Only an owner sees settings, accounts, activity and backups. The server&apos;s own owner account
        {me.id === 0 ? ` (you, ${me.email})` : ""} is not listed and cannot be removed here.
      </p>

      {users.map((u) => (
        <section key={Number(u.id)} className="adm-card adm-narrow">
          <h2>{String(u.name)}</h2>
          <p className="adm-muted">
            {String(u.email)} {!Number(u.active) && <span className="adm-badge">Switched off</span>}
          </p>
          <ActionForm action={updateUser} submit="Save">
            <input type="hidden" name="id" value={Number(u.id)} />
            <label htmlFor={`name_${u.id}`}>Name</label>
            <input id={`name_${u.id}`} name="name" defaultValue={String(u.name)} required maxLength={100} />
            <RoleSelect id={`role_${u.id}`} value={String(u.role)} />
            <label className="adm-check">
              <input type="checkbox" name="active" defaultChecked={Boolean(Number(u.active))} /> Can sign in
            </label>
          </ActionForm>
          <ActionForm action={resetUserPassword} submit="Give a new password" className="adm-form">
            <input type="hidden" name="id" value={Number(u.id)} />
          </ActionForm>
          <details className="adm-delete">
            <summary>Delete this account</summary>
            <form action={deleteUser}>
              <input type="hidden" name="id" value={Number(u.id)} />
              <button type="submit" className="adm-btn adm-btn-danger">
                Yes, delete
              </button>
            </form>
          </details>
        </section>
      ))}

      <section className="adm-card adm-narrow">
        <h2>Add an account</h2>
        <ActionForm action={addUser} submit="Add account">
          <label htmlFor="name">Name</label>
          <input id="name" name="name" required maxLength={100} />
          <label htmlFor="email">Email (used to sign in)</label>
          <input id="email" name="email" type="email" required maxLength={200} autoComplete="off" />
          <RoleSelect id="role" value="editor" />
          <label htmlFor="password">First password (at least {MIN_PASSWORD} characters)</label>
          <input id="password" name="password" type="password" minLength={MIN_PASSWORD} required autoComplete="new-password" />
        </ActionForm>
      </section>
    </AdminShell>
  );
}
