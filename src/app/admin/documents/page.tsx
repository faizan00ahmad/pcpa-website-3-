import type { Metadata } from "next";
import Link from "next/link";
import { categories } from "@/content/documents";
import { places } from "@/content/places";
import { requireAdmin } from "@/lib/server/auth";
import { getDocuments } from "@/lib/server/content";
import { AdminShell } from "../AdminShell";

export const metadata: Metadata = { title: "Documents admin" };

export default async function DocumentsAdmin({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  await requireAdmin("content");
  const { q = "", category = "" } = await searchParams;
  const all = await getDocuments();
  const rows = all.filter((d) => (!category || d.category === category) && (!q || `${d.id} ${d.title}`.toLowerCase().includes(q.toLowerCase())));
  const label = (key: string) => places.find((p) => p.key === key)?.label ?? key;

  return (
    <AdminShell current="/admin/documents">
      <div className="adm-head">
        <h1>Documents</h1>
        <Link className="adm-btn" href="/admin/documents/new">
          Upload document
        </Link>
      </div>
      <form className="adm-filters" method="get">
        <select name="category" defaultValue={category} aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <input name="q" defaultValue={q} placeholder="Search title or reference…" aria-label="Search" />
        <button type="submit" className="adm-btn">
          Filter
        </button>
      </form>
      <p className="adm-muted">
        {rows.length} of {all.length} documents
      </p>
      <div className="adm-card adm-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Ref.</th>
              <th>Title</th>
              <th>Category</th>
              <th>Shown on</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((d) => (
              <tr key={d.id}>
                <td>{d.id}</td>
                <td>
                  {d.title} {d.status && <span className="adm-badge">{d.status}</span>}
                </td>
                <td>{d.category}</td>
                <td>{["Download Centre", ...(d.places ?? []).map(label)].join(", ")}</td>
                <td>
                  <Link className="adm-link" href={`/admin/documents/${d.id}`}>
                    Edit
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
