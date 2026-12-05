import Link from "next/link";
import { can, type Area } from "@/lib/roles";
import { currentUser } from "@/lib/server/auth";
import { logoutAction } from "./actions";

const links: { href: string; label: string; area: Area }[] = [
  { href: "/admin", label: "Dashboard", area: "any" },
  { href: "/admin/submissions", label: "Submissions", area: "office" },
  { href: "/admin/members", label: "Members", area: "office" },
  { href: "/admin/news", label: "News", area: "content" },
  { href: "/admin/documents", label: "Documents", area: "content" },
  { href: "/admin/leadership", label: "Leadership", area: "content" },
  { href: "/admin/executive-committee", label: "Executive Committee", area: "content" },
  { href: "/admin/committees", label: "Committees", area: "content" },
  { href: "/admin/meetings", label: "Meetings & Elections", area: "content" },
  { href: "/admin/gallery", label: "Gallery", area: "content" },
  { href: "/admin/pages", label: "Page text", area: "content" },
  { href: "/admin/trash", label: "Deleted items", area: "any" },
  { href: "/admin/settings", label: "Settings", area: "owner" },
  { href: "/admin/users", label: "Accounts", area: "owner" },
  { href: "/admin/activity", label: "Activity", area: "owner" },
  { href: "/admin/system", label: "System", area: "owner" },
  { href: "/admin/account", label: "My account", area: "any" },
];

/** Sidebar and page area shared by the signed-in admin screens. */
export async function AdminShell({ current, children }: { current: string; children: React.ReactNode }) {
  const role = (await currentUser())?.role;
  return (
    <div className="adm adm-shell">
      <aside className="adm-side">
        <strong className="adm-brand">PCPA Admin</strong>
        <nav aria-label="Admin">
          {links.filter((l) => role && can(role, l.area)).map((l) => (
            <Link key={l.href} href={l.href} className={current === l.href ? "active" : ""} aria-current={current === l.href ? "page" : undefined}>
              {l.label}
            </Link>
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
