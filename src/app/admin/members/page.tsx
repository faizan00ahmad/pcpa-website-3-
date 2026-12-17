/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/server/auth";
import { getAllMembers } from "@/lib/server/content";
import { ActionForm } from "../ActionForm";
import { AdminShell } from "../AdminShell";
import { importMembers } from "./actions";
import { memberStatuses } from "@/lib/members";

export const metadata: Metadata = { title: "Members admin" };

const PAGE = 48;
const initials = (name: string) => name.replace(/[^A-Za-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");

export default async function MembersAdmin({ searchParams }: { searchParams: Promise<{ q?: string; cls?: string; status?: string; page?: string }> }) {
  await requireAdmin("office");
  const { q = "", cls = "", status = "", page: p = "1" } = await searchParams;
  const all = await getAllMembers();
  const s = q.trim().toLowerCase();
  const rows = all.filter((m) => (!cls || m.cls === cls) && (!status || (status === "inactive" ? m.status !== "Active" : m.status === status)) && (!s || `${m.no} ${m.company} ${m.city} ${m.person ?? ""} ${m.email ?? ""}`.toLowerCase().includes(s)));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const page = Math.min(pages, Math.max(1, Number(p) || 1));
  const query = (n: number) => new URLSearchParams({ q, cls, status, page: String(n) }).toString();

  return (
    <AdminShell current="/admin/members">
      <div className="adm-head">
        <h1>Members</h1>
        <Link className="adm-btn" href="/admin/members/new">
          Add member
        </Link>
      </div>
      <form className="adm-filters" method="get">
        <select name="cls" defaultValue={cls} aria-label="Class">
          <option value="">All classes</option>
          <option>Corporate</option>
          <option>Associate</option>
        </select>
        <select name="status" defaultValue={status} aria-label="Status">
          <option value="">Any status</option>
          {memberStatuses.map((x) => (
            <option key={x}>{x}</option>
          ))}
          <option value="inactive">Not active</option>
        </select>
        <input name="q" defaultValue={q} placeholder="Search number, company, city, person or email…" aria-label="Search" />
        <button type="submit" className="adm-btn">
          Filter
        </button>
      </form>

      <details className="adm-card adm-import">
        <summary>Import and export (Excel / CSV)</summary>
        <p>
          <a className="adm-link" href="/admin/members/export">
            Download all members (CSV)
          </a>
        </p>
        <p className="adm-muted">
          To enter the real membership numbers: download, change the membership_no column in Excel, save as CSV and import it here. Keep the id column as it is. Rows without an id are added as new members. The city, person, email, status, joined, fee_year and paid_on columns are optional, and a column that is not in the file is left unchanged; dates are written YYYY-MM-DD (format the column as Text in Excel). Import never deletes anyone.
        </p>
        <ActionForm action={importMembers} submit="Import">
          <input name="csv" type="file" accept=".csv" required aria-label="CSV file" />
        </ActionForm>
      </details>

      <p className="adm-muted">
        {rows.length} of {all.length} members
      </p>
      <ul className="adm-cards">
        {rows.slice((page - 1) * PAGE, page * PAGE).map((m) => (
          <li key={m.id} className="adm-card adm-item adm-member">
            {m.photo ? <img src={m.photo} alt="" /> : <span className="adm-initials">{initials(m.company)}</span>}
            <strong>{m.company}</strong>
            <span className="adm-muted">
              {m.cls} · {m.city || "—"}
            </span>
            <span className="adm-muted">{m.person ?? "No contact person"}</span>
            <span className="adm-badge">{m.no}</span>
            {m.status !== "Active" && <span className="adm-badge new">{m.status}, not in directory</span>}
            {m.feeYear && <span className="adm-muted">Fee paid: {m.feeYear}</span>}
            <Link className="adm-link" href={`/admin/members/${m.id}`}>
              Edit
            </Link>
          </li>
        ))}
      </ul>
      {pages > 1 && (
        <p className="adm-pager">
          {page > 1 && (
            <Link className="adm-link" href={`/admin/members?${query(page - 1)}`}>
              ← Previous
            </Link>
          )}
          <span>
            Page {page} of {pages}
          </span>
          {page < pages && (
            <Link className="adm-link" href={`/admin/members?${query(page + 1)}`}>
              Next →
            </Link>
          )}
        </p>
      )}
    </AdminShell>
  );
}
