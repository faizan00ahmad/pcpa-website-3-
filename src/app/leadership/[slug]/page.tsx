import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { Notice } from "@/components/blocks";
import { ProfileCards } from "@/components/ProfileCards";
import { CabinetCards } from "@/components/CabinetCards";
import { Icon, type IconName } from "@/components/Icon";
import { RequestForm } from "@/features/RequestForm";
import { requestForm } from "@/features/forms";
import { ECTable } from "@/features/ECTable";
import { portraitOf } from "@/lib/committees";
import { termLabel } from "@/lib/dates";
import { getCommittees, getExecutive } from "@/lib/server/committees";
import { getLeadership } from "@/lib/server/leadership";
import { ChairmenCatalog } from "@/components/ChairmenCatalog";
import { CommitteeList } from "@/components/CommitteeList";
import { getSettings } from "@/lib/server/settings";
import { officeKeys, tel } from "@/lib/settings";
import { secretariatServices } from "@/content/membership";
import { RelatedDocs } from "@/components/RelatedDocs";
import { getDocuments } from "@/lib/server/content";
import Image from "next/image";

const svcIcon: Record<string, IconName> = { membership: "users", meeting: "calendar", complaint: "megaphone", document: "doc", member: "shield", general: "mail" };

const pages: Record<string, { title: string; subtitle: string }> = {
  cabinet: { title: "Cabinet", subtitle: "Office bearers of the current term" },
  "executive-committee": { title: "Executive Committee", subtitle: "Members elected for the current term" },
  "core-committees": { title: "Core Committees", subtitle: "The main committees of the Association" },
  "other-committees": { title: "Other Committees", subtitle: "Other approved committees of the Association" },
  "former-chairmen": { title: "Former Chairmen", subtitle: "From the first elected Chairman to today" },
  secretariat: { title: "Secretariat", subtitle: "Offices, services and requests" },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: pages[slug]?.title ?? "Leadership" };
}

export default async function LeadershipPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "committees") redirect("/leadership/core-committees");
  const meta = pages[slug];
  if (!meta) notFound();
  const [{ cabinet, term }, committees, executive] = await Promise.all([getLeadership(), getCommittees(), getExecutive()]);
  const withPhotos = (list: typeof executive.corporate) => list.map((m) => ({ ...m, photo: portraitOf(committees.portraits, m.person, m.company) }));
  const { offices } = await getSettings();

  return (
    <PageFrame title={meta.title} subtitle={meta.subtitle} section="leadership" current={`/leadership/${slug}`}>
      {slug === "cabinet" && (
        <>
          <h2 className="pc-sr">Cabinet</h2>
          <CabinetCards people={cabinet} />
          <RelatedDocs
            place="cabinet"
            title="Latest office bearers list"
            intro="The notification announcing the office bearers. Preview it here or download the PDF."
            ids={["DL-041"]}
            notes={{ "DL-041": "Election result for 2026-28 and the complete list of office bearers · 30 Sep 2026" }}
          />
        </>
      )}

      {slug === "executive-committee" && (
        <>
          <h2 className="pc-h2">{executive.title}</h2>
          <Notice>
            The {executive.corporate.length} Corporate and {executive.associate.length} Associate class members below were declared elected{executive.declared ? ` on ${executive.declared}` : ""}, as per the Trade Organizations Rules, 2013.
          </Notice>
          <ECTable
            groups={[
              { cls: "Corporate", rows: withPhotos(executive.corporate) },
              { cls: "Associate", rows: withPhotos(executive.associate) },
            ]}
          />
        </>
      )}

      {(slug === "core-committees" || slug === "other-committees") && (
        <>
          <p className="pc-lead">Choose a committee to see its convener and members for the {termLabel(term)} term.</p>
          <CommitteeList group={slug === "core-committees" ? "main" : "other"} />
          {committees.notice && <Notice>{committees.notice}</Notice>}
        </>
      )}

      {slug === "former-chairmen" && (
        <>
          <ChairmenCatalog />
        </>
      )}

      {slug === "secretariat" && (
        <>
          <p className="pc-lead">The PCPA Secretariat runs the Association&apos;s day-to-day work from two offices. Call the person below or send a request.</p>
          <div className="pc-offices">
            {officeKeys.map((k) => offices[k]).map((o) => (
              <section key={o.name} className="pc-office">
                <header className="pc-office-head">
                  <span className="pc-icon">
                    <Icon name="building" size={22} />
                  </span>
                  <div>
                    <h2 className="pc-h3">{o.name}</h2>
                    <p className="pc-muted">
                      <Icon name="pin" size={14} /> {o.address}
                    </p>
                  </div>
                </header>
                <ul className="pc-office-people">
                  {o.contacts.map((c) => (
                    <li key={c.name}>
                      {c.photo && <Image className="pc-office-photo" src={c.photo} alt={c.name} width={150} height={200} sizes="75px" />}
                      <div>
                        <strong>{c.name}</strong>
                        <span>{c.role}</span>
                      </div>
                      <a className="pc-btn pc-btn-outline pc-btn-sm" href={tel(c.phone)} aria-label={`Call ${c.name}`}>
                        <Icon name="phone" size={14} /> {c.phone}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="pc-office-main">
                  <Icon name="phone" size={16} /> Office line <a href={tel(o.phone)}>{o.phone}</a>
                </p>
              </section>
            ))}
          </div>
          <h2 className="pc-h2">Secretariat services</h2>
          <ul className="pc-svc">
            {secretariatServices.map((s) => (
              <li key={s.key} className="pc-svc-tile">
                <span className="pc-icon">
                  <Icon name={svcIcon[s.key] ?? "check"} size={20} />
                </span>
                <strong>{s.title}</strong>
              </li>
            ))}
          </ul>
          <div id="secretariat-form">
            <RequestForm config={requestForm()} />
          </div>
          <p className="pc-muted">
            Prefer to complain or suggest? <Link className="pc-link" href="/complaints">Use the complaints form</Link>.
          </p>
        </>
      )}
    </PageFrame>
  );
}
