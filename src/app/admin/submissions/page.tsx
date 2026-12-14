import type { Metadata } from "next";
import Link from "next/link";
import { statusesFor } from "@/features/statuses";
import { requireAdmin } from "@/lib/server/auth";
import { kinds, listSubmissions, summaryOf } from "@/lib/server/submissions";
import { AdminShell, when } from "../AdminShell";

export const metadata: Metadata = { title: "Submissions" };

const PAGE = 50;

export default async function SubmissionsPage({ searchParams }: { searchParams: Promise<{ kind?: string; status?: string; q?: string; mail?: string; page?: string }> }) {
  await requireAdmin("office");
  const { kind = "", status = "", q = "", mail = "", page: p = "1" } = await searchParams;
  const page = Math.max(1, Number(p) || 1);
  const { rows, total } = await listSubmissions({ kind, status, q, mail }, PAGE, (page - 1) * PAGE);
  const statuses = Array.from(new Set((kind ? [kind] : kinds).flatMap((k) => statusesFor(k))));
  const query = (extra: Record<string, string>) => new URLSearchParams({ kind, status, q, mail, ...extra }).toString();

  return (
    <AdminShell current="/admin/submissions">
      <h1>Submissions</h1>
      <form className="adm-filters" method="get">
        <select name="kind" defaultValue={kind} aria-label="Type">
          <option value="">All types</option>
          {kinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
        <select name="status" defaultValue={status} aria-label="Status">
          <option value="">All statuses</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <input name="q" defaultValue={q} placeholder="Search reference, name, company…" aria-label="Search" />
        <button type="submit" className="adm-btn">
          Filter
        </button>
        <a className="adm-link" href={`/admin/submissions/export?${query({})}`}>
          Export to Excel (CSV)
        </a>
      </form>

      <p className="adm-muted">
        {total} found{mail === "problem" && " (emails not sent)"}
      </p>
      <div className="adm-card adm-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Reference</th>
              <th>Type</th>
              <th>From / subject</th>
              <th>Received</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.ref}>
                <td>
                  <Link className="adm-link" href={`/admin/submissions/${s.ref}`}>
                    {s.data.pre_ref || s.ref}
                  </Link>
                </td>
                <td>{s.kind}</td>
                <td>{summaryOf(s.data, s.kind)}</td>
                <td>{when(s.createdAt)}</td>
                <td>
                  <span className={`adm-badge${s.status === "Received" ? " new" : ""}`}>{s.status}</span>
                </td>
              </tr>
            ))}
            {!rows.length && (
              <tr>
                <td colSpan={5} className="adm-muted">
                  Nothing to show.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {total > PAGE && (
        <p className="adm-pager">
          {page > 1 && (
            <Link className="adm-link" href={`/admin/submissions?${query({ page: String(page - 1) })}`}>
              ← Newer
            </Link>
          )}
          <span>
            Page {page} of {Math.ceil(total / PAGE)}
          </span>
          {page * PAGE < total && (
            <Link className="adm-link" href={`/admin/submissions?${query({ page: String(page + 1) })}`}>
              Older →
            </Link>
          )}
        </p>
      )}
    </AdminShell>
  );
}
