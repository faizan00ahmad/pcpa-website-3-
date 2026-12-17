import type { Metadata } from "next";
import Link from "next/link";
import { can } from "@/lib/roles";
import { requireAdmin } from "@/lib/server/auth";
import { retryDueEmails } from "@/lib/server/mail";
import { cleanOrphans } from "@/lib/server/maintenance";
import { dashboardStats, type Count } from "@/lib/server/stats";
import { listSubmissions, summaryOf } from "@/lib/server/submissions";
import { AdminShell, when } from "./AdminShell";

export const metadata: Metadata = { title: "Admin dashboard" };

function Stat({ label, value, href }: { label: string; value: number; href?: string }) {
  const body = (
    <>
      <span>{label}</span>
      <b>{value.toLocaleString("en-US")}</b>
    </>
  );
  return href ? (
    <Link className="adm-card adm-stat" href={href}>
      {body}
    </Link>
  ) : (
    <div className="adm-card adm-stat">{body}</div>
  );
}

function Bars({ rows, empty }: { rows: Count[]; empty: string }) {
  if (!rows.length) return <p className="adm-muted">{empty}</p>;
  const max = Math.max(...rows.map((r) => r.count));
  return (
    <ul className="adm-bars">
      {rows.map((r) => (
        <li key={r.label}>
          <span>{r.label || "Not listed"}</span>
          <i style={{ width: `${(r.count / max) * 100}%` }} aria-hidden />
          <b>{r.count}</b>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const me = await requireAdmin("any");
  const office = can(me.role, "office");
  const { denied } = await searchParams;
  void cleanOrphans().catch(() => {});
  void retryDueEmails().catch(() => {});
  const [s, latest, fresh] = await Promise.all([dashboardStats(), listSubmissions({}, 5), listSubmissions({ status: "Received" }, 0)]);
  const top = s.cities.slice(0, 10);
  const rest = s.cities.slice(10).reduce((n, c) => n + c.count, 0);

  return (
    <AdminShell current="/admin">
        <h1>Dashboard</h1>
        {denied && (
          <p className="adm-error" role="alert">
            Your account does not have access to that screen.
          </p>
        )}

        {office && (
        <>
        <h2>Members</h2>
        <div className="adm-stats">
          <Stat label="All members" value={s.members} />
          <Stat label="Not active" value={s.inactive} href="/admin/members?status=inactive" />
          {s.classes.map((c) => (
            <Stat key={c.label} label={`${c.label} class`} value={c.count} />
          ))}
        </div>

        <h2>Received from the website</h2>
        <div className="adm-stats">
          <Stat label="New (not yet handled)" value={fresh.total} href="/admin/submissions?status=Received" />
          <Stat label="Membership applications" value={s.kind("Membership application")} href="/admin/submissions?kind=Membership%20application" />
          <Stat label="Renewal requests" value={s.kind("Membership renewal")} href="/admin/submissions?kind=Membership%20renewal" />
          <Stat label="Complaints" value={s.kind("Complaint")} href="/admin/submissions?kind=Complaint" />
          <Stat label="Suggestions" value={s.kind("Suggestion")} href="/admin/submissions?kind=Suggestion" />
          <Stat label="Secretariat requests" value={s.kind("Secretariat request")} href="/admin/submissions?kind=Secretariat%20request" />
          <Stat label="Messages" value={s.kind("Message")} href="/admin/submissions?kind=Message" />
          <Stat label="Career applications" value={s.kind("Career application")} href="/admin/submissions?kind=Career%20application" />
          <Stat label="Emails not sent" value={s.mailProblems} href="/admin/submissions?mail=problem" />
        </div>
        <section className="adm-card adm-latest">
          <h2>Latest submissions</h2>
          {latest.rows.length === 0 && <p className="adm-muted">Nothing received yet.</p>}
          <ul>
            {latest.rows.map((r) => (
              <li key={r.ref}>
                <Link className="adm-link" href={`/admin/submissions/${r.ref}`}>
                  {r.ref}
                </Link>
                <span>
                  {r.kind}: {summaryOf(r.data, r.kind)}
                </span>
                <small>
                  {when(r.createdAt)} · {r.status}
                </small>
              </li>
            ))}
          </ul>
        </section>
        </>
        )}

        <h2>Content</h2>
        <div className="adm-stats">
          <Stat label="Published news" value={s.news} />
          <Stat label="Documents" value={s.documents} />
        </div>

        {office && (
          <div className="adm-two">
            <section className="adm-card">
              <h2>Members by city</h2>
              <Bars rows={rest ? [...top, { label: "Other cities", count: rest }] : top} empty="No members yet." />
            </section>
            <section className="adm-card">
              <h2>Complaints by status</h2>
              <Bars rows={s.complaintStatus} empty="No complaints received yet." />
            </section>
          </div>
        )}
    </AdminShell>
  );
}
