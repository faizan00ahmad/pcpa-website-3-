import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { Notice } from "@/components/blocks";
import { ProfileCards } from "@/components/ProfileCards";
import { CabinetCards } from "@/components/CabinetCards";
import { Icon, type IconName } from "@/components/Icon";
import { RequestForm } from "@/features/RequestForm";
import { requestForm } from "@/features/forms";
import { ECTable } from "@/features/ECTable";
import { ecAssociate, ecCorporate, ecDeclared } from "@/content/ec-2026-28";
import { cabinet } from "@/content/people";
import { ChairmenCatalog } from "@/components/ChairmenCatalog";
import { committeeDocs, publicVsConfidential } from "@/content/committees";
import { CommitteeList } from "@/components/CommitteeList";
import { SeeMore } from "@/features/SeeMore";
import { offices } from "@/content/site";
import { secretariatServices } from "@/content/membership";
import { RelatedDocs } from "@/components/RelatedDocs";
import { getDocuments } from "@/lib/server/content";
import { Avatar } from "@/components/ProfileCards";

const svcIcon: Record<string, IconName> = { membership: "users", meeting: "calendar", complaint: "megaphone", document: "doc", member: "shield", general: "mail" };

const pages: Record<string, { title: string; subtitle: string }> = {
  cabinet: { title: "Cabinet", subtitle: "Office bearers of the current term" },
  "executive-committee": { title: "Executive Committee", subtitle: "Members of the 2026-2028 term" },
  committees: { title: "Committees", subtitle: "Committees of the Association, 2026-28" },
  "former-chairmen": { title: "Former Chairmen", subtitle: "Chairmen of the Association, 2008 to today" },
  secretariat: { title: "Secretariat", subtitle: "Offices, services and requests" },
};

export function generateStaticParams() {
  return Object.keys(pages).map((slug) => ({ slug }));
}
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: pages[slug]?.title ?? "Leadership" };
}

export default async function LeadershipPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = pages[slug];
  if (!meta) notFound();
  const committeeCount = (await getDocuments()).filter((d) => d.places?.includes("committees")).length;

  return (
    <PageFrame title={meta.title} subtitle={meta.subtitle} section="leadership" current={`/leadership/${slug}`}>
      {slug === "cabinet" && (
        <>
          <h2 className="pc-sr">Cabinet</h2>
          <CabinetCards people={cabinet} />
          <RelatedDocs
            place="cabinet"
            title="Latest office bearers list"
            intro="The notification announcing the 2026-28 office bearers. Preview it here or download the PDF."
            ids={["DL-041"]}
            notes={{ "DL-041": "Election result for 2026-28 and the complete list of office bearers · 30 Sep 2026" }}
          />
        </>
      )}

      {slug === "executive-committee" && (
        <>
          <h2 className="pc-h2">Current term (2026-2028)</h2>
          <Notice>
            The 15 Corporate and 15 Associate class members below were declared elected unopposed on {ecDeclared}, as per the Trade Organizations Rules, 2013.
          </Notice>
          <ECTable
            groups={[
              { cls: "Corporate", rows: ecCorporate },
              { cls: "Associate", rows: ecAssociate },
            ]}
          />
        </>
      )}

      {slug === "committees" && (
        <>
          <p className="pc-lead">Choose a committee to see its convener and members for the 2026-28 term.</p>
          <CommitteeList />
          <Notice>{publicVsConfidential}</Notice>
          <RelatedDocs place="committees" take={3} title="Committee documents" intro="Announcement letters and committee forms. Preview here or download the PDF." ids={committeeDocs} />
          {committeeCount > 3 && (
            <SeeMore count={committeeCount - 3}>
              <RelatedDocs place="committees" skip={3} title="More committee documents" headingClass="pc-sr" ids={committeeDocs} notes={{ "DL-037": "HR Committee form (MEM-05) used to record membership admission decisions" }} />
            </SeeMore>
          )}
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
            {[offices.multan, offices.lahore].map((o) => (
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
                      <Avatar name={c.name} size={48} />
                      <div>
                        <strong>{c.name}</strong>
                        <span>{c.role}</span>
                      </div>
                      <a className="pc-btn pc-btn-outline pc-btn-sm" href={`tel:${c.phone.replace(/-/g, "")}`} aria-label={`Call ${c.name}`}>
                        <Icon name="phone" size={14} /> {c.phone}
                      </a>
                    </li>
                  ))}
                </ul>
                <p className="pc-office-main">
                  <Icon name="phone" size={16} /> Office line <a href={`tel:${o.phone.replace(/-/g, "")}`}>{o.phone}</a>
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
          <RequestForm config={requestForm()} />
          <p className="pc-muted">
            Prefer to complain or suggest? <Link className="pc-link" href="/complaints">Use the complaints form</Link>.
          </p>
        </>
      )}
    </PageFrame>
  );
}
