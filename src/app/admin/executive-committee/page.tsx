import type { Metadata } from "next";
import Link from "next/link";
import { formatExecutive } from "@/lib/committees";
import { requireAdmin } from "@/lib/server/auth";
import { EXECUTIVE_KEY, getExecutive } from "@/lib/server/committees";
import { ActionForm } from "../ActionForm";
import { AdminShell } from "../AdminShell";
import { Versions } from "../Versions";
import { restoreExecutive, saveExecutive } from "./actions";

export const metadata: Metadata = { title: "Executive Committee" };

export default async function ExecutiveAdmin() {
  await requireAdmin("content");
  const d = await getExecutive();
  return (
    <AdminShell current="/admin/executive-committee">
      <h1>Executive Committee</h1>
      <p className="adm-muted">
        One member per line: <b>Membership no. | Name | Company</b>. The lines are numbered in this order. Pictures are added under <Link className="adm-link" href="/admin/committees">Committees → Portraits</Link>.
      </p>
      <ActionForm action={saveExecutive} submit="Save Executive Committee">
        <label htmlFor="title">Title (with the term, for example Executive Committee 2026-2028)</label>
        <input id="title" name="title" defaultValue={d.title} maxLength={200} required />
        <label htmlFor="declared">Date the members were declared elected</label>
        <input id="declared" name="declared" defaultValue={d.declared} maxLength={40} />
        <label htmlFor="corporate">Corporate class</label>
        <textarea id="corporate" name="corporate" rows={17} defaultValue={formatExecutive(d.corporate)} />
        <label htmlFor="associate">Associate class</label>
        <textarea id="associate" name="associate" rows={17} defaultValue={formatExecutive(d.associate)} />
      </ActionForm>
      <Versions block={EXECUTIVE_KEY} action={restoreExecutive} />
    </AdminShell>
  );
}
