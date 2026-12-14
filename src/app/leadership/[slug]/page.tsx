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

const svcIcon: Record<string, IconName> = { membership: "users", meeting: "calendar", complaint: "megaphone", document: "doc", member: "shield", general: "mail", government: "building", farmer: "sprout" };

const pages: Record<string, { title: string; subtitle: string }> = {
  cabinet: { title: "Cabinet", subtitle: "Office bearers of the current term" },
  "executive-committee": { title: "Executive Committee", subtitle: "Members elected for the current term" },
  "core-committees": { title: "Core Committees", subtitle: "The main committees of the Association" },
  "specialized-committees": { title: "Specialized Committees", subtitle: "Specialized committees of the Association" },
  "former-chairmen": { title: "Former Chairmen", subtitle: "From the first elected Chairman to today" },
  secretariat: { title: "Secretariat", subtitle: "Offices, services and requests" },
};

/** The Purpose panel shown above the cards on the Core Committees, Specialized Committees and Secretariat pages. */
function Purpose({ text }: { text: string }) {
  return (
    <section className="pc-purpose" aria-labelledby="pc-purpose-title">
      <p id="pc-purpose-title" className="pc-purpose-label">
        Purpose
      </p>
      <p className="pc-purpose-text">{text}</p>
    </section>
  );
}

/** The Purpose text of the three pages, as supplied by PCPA. */
const purposes: Record<string, string> = {
  "core-committees":
    "PCPA's Core Committees strengthen the Association's governance through dedicated oversight of human resources, information technology, finance and legal affairs. They promote accountability, improve internal systems and support effective services for members.",
  "specialized-committees":
    "PCPA's Specialized Committees bring together industry expertise to address emerging challenges and advance agricultural development. Their work supports technical progress, strategic planning, resource mobilisation, digital innovation and value addition for the benefit of members and Pakistan's agricultural sector.",
  secretariat:
    "The PCPA Secretariat serves as the Association's administrative centre, connecting its leadership, committees and members. Through its Multan Head Office and Lahore Office, it manages daily operations, coordinates meetings and correspondence, maintains records and supports the implementation of the Association's decisions.",
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: pages[slug]?.title ?? "Leadership" };
}

export default async function LeadershipPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "committees") redirect("/leadership/core-committees");
  if (slug === "other-committees") redirect("/leadership/specialized-committees");
  const meta = pages[slug];
  if (!meta) notFound();
  const [{ cabinet }, committees, executive] = await Promise.all([getLeadership(), getCommittees(), getExecutive()]);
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

      {(slug === "core-committees" || slug === "specialized-committees") && (
        <>
          <Purpose text={purposes[slug]} />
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
          <Purpose text={purposes.secretariat} />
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
