import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { listTrash } from "@/lib/server/trash";
import { ActionForm } from "../ActionForm";
import { AdminShell, when } from "../AdminShell";
import { purgeItem, restoreItem } from "./actions";

export const metadata: Metadata = { title: "Deleted items" };

export default async function TrashPage() {
  const me = await requireAdmin("any");
  const items = await listTrash(me.role);
  return (
    <AdminShell current="/admin/trash">
      <h1>Deleted items</h1>
      <p className="adm-muted">News, documents and members that were deleted. They are not on the website. Restore one, or remove it for good together with its files.</p>
      {!items.length && <p className="adm-muted">Nothing here.</p>}
      {items.map((d) => (
        <section key={d.id} className="adm-card">
          <strong>{d.title}</strong>
          <p className="adm-muted">
            {d.label} · {d.ref} · deleted {when(d.at)}
          </p>
          <ActionForm action={restoreItem} submit="Restore">
            <input type="hidden" name="id" value={d.id} />
          </ActionForm>
          <details className="adm-delete">
            <summary>Remove for good</summary>
            <p className="adm-error">This cannot be undone.</p>
            <form action={purgeItem}>
              <input type="hidden" name="id" value={d.id} />
              <button type="submit" className="adm-btn adm-btn-danger">
                Yes, remove for good
              </button>
            </form>
          </details>
        </section>
      ))}
    </AdminShell>
  );
}
