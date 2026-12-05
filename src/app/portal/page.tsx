import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { PortalPassword, PortalSignIn } from "@/features/PortalForms";
import { portalSignOut } from "@/features/portalActions";
import { showDate } from "@/lib/dates";
import { MIN_PASSWORD } from "@/lib/password";
import { currentMember, memberRequests, portalConfigured } from "@/lib/server/portal";
import { getSettings } from "@/lib/server/settings";

export const metadata: Metadata = { title: "Member Portal", robots: { index: false } };

export default async function PortalPage() {
  const member = await currentMember();
  const settings = await getSettings();
  const help = (
    <p>
      For access or a forgotten password, write to <a href={`mailto:${settings.email}`}>{settings.email}</a> or call {settings.phone}.
    </p>
  );

  if (!member) {
    return (
      <PageFrame banner="aerial" title="Member Portal" subtitle="Your membership record and requests">
        <div className="pc-portal-login">
          {portalConfigured() ? <PortalSignIn /> : <p className="pc-alert">The Member Portal is not set up on this server yet.</p>}
          {help}
        </div>
      </PageFrame>
    );
  }

  const requests = await memberRequests(member);
  const facts: [string, string][] = [
    ["Membership number", member.no],
    ["Class", member.cls],
    ["Status", member.status],
    ["Joined", showDate(member.joined) || "—"],
    ["Fee paid for", member.feeYear || "—"],
    ["Payment date", showDate(member.paidOn) || "—"],
    ["Authorized person", member.person ?? "—"],
    ["Email", member.email ?? "—"],
    ["City", member.city || "—"],
  ];

  return (
    <PageFrame banner="aerial" title="Member Portal" subtitle={member.company}>
      <div className="pc-portal-head">
        <h2 className="pc-h2">{member.company}</h2>
        <form action={portalSignOut}>
          <button type="submit" className="pc-btn pc-btn-outline">
            Sign out
          </button>
        </form>
      </div>
      <div className="pc-portal-grid">
        <section className="pc-card pc-form">
          <h2 className="pc-h3">Membership record</h2>
          <dl className="pc-portal-facts">
            {facts.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="pc-actions">
            <Link className="pc-btn pc-btn-primary" href="/membership/renew">
              Renew or update details
            </Link>
            <Link className="pc-btn pc-btn-outline" href="/downloads">
              Download centre
            </Link>
          </div>
        </section>
        <PortalPassword minLength={MIN_PASSWORD} />
      </div>
      <section className="pc-card pc-form pc-portal-requests">
        <h2 className="pc-h3">Your requests</h2>
        {!requests.length && <p>Nothing yet. Requests sent with your recorded email address, and renewals with your membership number, appear here.</p>}
        <ul>
          {requests.map((r) => (
            <li key={r.ref}>
              <strong>
                {r.kind} · {r.ref}
              </strong>
              <span>
                {showDate(r.createdAt.slice(0, 10))} · {r.status}
              </span>
              {r.reply && <p>{r.reply}</p>}
            </li>
          ))}
        </ul>
      </section>
      {help}
    </PageFrame>
  );
}
