import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categories } from "@/content/documents";
import { places } from "@/content/places";
import { requireAdmin } from "@/lib/server/auth";
import { getDocuments } from "@/lib/server/content";
import { ActionForm } from "../../ActionForm";
import { AdminShell } from "../../AdminShell";
import { DeleteBox } from "../../DeleteBox";
import { deleteDocument, saveDocument } from "../actions";

export const metadata: Metadata = { title: "Edit document" };

export default async function EditDocument({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("content");
  const { id } = await params;
  const doc = (await getDocuments()).find((d) => d.id === id);
  if (!doc && id !== "new") notFound();

  return (
    <AdminShell current="/admin/documents">
      <p>
        <Link className="adm-link" href="/admin/documents">
          ← All documents
        </Link>
      </p>
      <h1>{doc ? `Edit ${doc.id}` : "Upload document"}</h1>
      <div className="adm-card adm-narrow">
        <ActionForm action={saveDocument} submit="Save">
          <input type="hidden" name="id" value={doc?.id ?? ""} />
          <label htmlFor="title">Title *</label>
          <input id="title" name="title" defaultValue={doc?.title} required maxLength={200} />
          <label htmlFor="file">{doc ? "Replace file (optional)" : "File *"} – PDF or Word (.docx), up to 20 MB</label>
          {doc && (
            <a className="adm-link" href={doc.file} target="_blank" rel="noopener noreferrer">
              Open current file
            </a>
          )}
          <input id="file" name="file" type="file" accept=".pdf,.docx" required={!doc} />
          <label htmlFor="category">Category *</label>
          <select id="category" name="category" defaultValue={doc?.category ?? ""} required>
            <option value="" disabled>
              Select…
            </option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <fieldset className="adm-places">
            <legend>Also show on these pages (every document is in the Download Centre)</legend>
            {places.map((p) => (
              <label key={p.key}>
                <input type="checkbox" name="places" value={p.key} defaultChecked={doc?.places?.includes(p.key)} /> {p.label}
              </label>
            ))}
          </fieldset>
          <label htmlFor="year">Year</label>
          <input id="year" name="year" defaultValue={doc ? doc.year : String(new Date().getFullYear())} maxLength={4} inputMode="numeric" />
          <label htmlFor="date">Date as shown (optional, for example 12 Oct 2026)</label>
          <input id="date" name="date" defaultValue={doc?.date} maxLength={40} />
          <label htmlFor="authority">Issued by</label>
          <input id="authority" name="authority" defaultValue={doc?.authority ?? "PCPA Secretariat"} maxLength={200} />
          <label htmlFor="status">Status</label>
          <select id="status" name="status" defaultValue={doc ? (doc.status ?? "") : "Latest"}>
            <option value="">None</option>
            <option>Latest</option>
            <option>Superseded</option>
          </select>
          <label className="adm-check">
            <input type="checkbox" name="featured" defaultChecked={doc?.featured} /> Featured (listed first)
          </label>
        </ActionForm>
        {doc && <DeleteBox action={deleteDocument} id={doc.id} what="document" note={doc.file.startsWith("/media/") ? "The file is removed too." : "It leaves the website's lists, but the original file stays on the server at its address."} />}
      </div>
    </AdminShell>
  );
}
