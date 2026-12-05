import type { Metadata } from "next";
import { fields, format, help } from "@/lib/pages";
import { requireAdmin } from "@/lib/server/auth";
import { getPages, PAGES_KEY } from "@/lib/server/pages";
import { ActionForm } from "../ActionForm";
import { AdminShell } from "../AdminShell";
import { Versions } from "../Versions";
import { restorePages, savePages } from "./actions";

export const metadata: Metadata = { title: "Page text" };

export default async function PagesAdmin() {
  await requireAdmin("content");
  const content = await getPages();
  const groups = [...new Set(fields.map((f) => f.group))];
  return (
    <AdminShell current="/admin/pages">
      <h1>Page text</h1>
      <p className="adm-muted">The wording of the home page headings and service tiles, and of the About, Membership, Complaint guideline and Careers pages.</p>
      <ActionForm action={savePages} submit="Save page text">
        {groups.map((g) => (
          <fieldset key={g} className="adm-card">
            <legend>{g}</legend>
            {fields
              .filter((f) => f.group === g)
              .map((f) => {
                const value = format(f.kind, content[f.key]);
                return (
                  <div key={f.key} className="adm-form">
                    <label htmlFor={f.key}>{f.label}</label>
                    {help[f.kind] && <span className="adm-muted">{help[f.kind]}</span>}
                    <textarea id={f.key} name={f.key} rows={Math.min(14, Math.max(3, value.split("\n").length + 1, Math.ceil(value.length / 90)))} defaultValue={value} />
                  </div>
                );
              })}
          </fieldset>
        ))}
      </ActionForm>
      <Versions block={PAGES_KEY} action={restorePages} />
    </AdminShell>
  );
}
