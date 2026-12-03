import Link from "next/link";
import { logoutAction } from "./actions";

const upcoming = ["Settings"];
const links = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/submissions", label: "Submissions" },
  { href: "/admin/news", label: "News" },
  { href: "/admin/documents", label: "Documents" },
  { href: "/admin/members", label: "Members" },
  { href: "/admin/leadership", label: "Leadership" },
  { href: "/admin/meetings", label: "Meetings & Elections" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/activity", label: "Activity" },
];

/** Sidebar and page area shared by the signed-in admin screens. */
export function AdminShell({ current, children }: { current: string; children: React.ReactNode }) {
  return (
    <div className="adm adm-shell">
      <aside className="adm-side">
        <strong className="adm-brand">PCPA Admin</strong>
        <nav aria-label="Admin">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={current === l.href ? "active" : ""} aria-current={current === l.href ? "page" : undefined}>
              {l.label}
            </Link>
          ))}
          {upcoming.map((item) => (
            <span key={item} className="adm-soon">
              {item} <small>soon</small>
            </span>
          ))}
        </nav>
        <Link href="/" className="adm-sidelink">
          View website
        </Link>
        <form action={logoutAction}>
          <button type="submit" className="adm-btn adm-btn-quiet">
            Sign out
          </button>
        </form>
      </aside>
      <div className="adm-main">
        {process.env.VERCEL && !process.env.DATABASE_URL && <p className="adm-error">Demonstration server: changes and submissions here are not kept permanently.</p>}
        {children}
      </div>
    </div>
  );
}

export const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" });
