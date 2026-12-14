import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageFrame } from "@/components/PageFrame";
import { InfoCard, Notice } from "@/components/blocks";
import { PhotoStrip, photoSets } from "@/components/Figures";
import { AboutMore, InfoRows, Statement } from "@/components/AboutBits";
import { RelatedDocs } from "@/components/RelatedDocs";
import { getPages } from "@/lib/server/pages";
import type { IconName } from "@/components/Icon";

const pages: Record<string, { title: string; subtitle: string }> = {
  history: { title: "History", subtitle: "Our story and where PCPA stands today" },
  vision: { title: "Vision", subtitle: "Where we are heading" },
  mission: { title: "Mission", subtitle: "What we commit to" },
  objectives: { title: "Objectives", subtitle: "What the Association works for" },
  governance: { title: "Governance", subtitle: "How PCPA is led, elected and regulated" },
  affiliations: { title: "Affiliations", subtitle: "Regulators and bodies PCPA works with" },
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: pages[slug]?.title ?? "About" };
}

/** Turns the words "Founding Members" into the link to their page, wherever the text (also as edited in admin) has them. */
function linkFounders(paragraph: string) {
  const [before, ...after] = paragraph.split("Founding Members");
  if (!after.length) return paragraph;
  return (
    <>
      {before}
      <Link href="/leadership/founding-members" className="pc-inline-link">
        Founding Members
      </Link>
      {after.join("Founding Members")}
    </>
  );
}

export default async function AboutSub({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const meta = pages[slug];
  if (!meta) notFound();
  const href = `/about/${slug}`;
  const { affiliations, governance, history, howWeDeliver, milestones, mission, objectives, principles, vision } = await getPages();

  return (
    <PageFrame title={meta.title} subtitle={meta.subtitle} section="about" current={href}>
      {slug === "history" && (
        <Statement tag="Our History" src="/images/slider/slide-15.jpg" alt="Members meeting around the table at the PCPA Secretariat" pos="50% 50%">
          {history.map((paragraph) => (
            <p key={paragraph} className="pc-statement-lead">
              {linkFounders(paragraph)}
            </p>
          ))}
        </Statement>
      )}
      {slug === "history" && (
        <>
          <h2 className="pc-h2">PCPA in brief</h2>
          <InfoRows items={milestones} icons={["users", "building", "shield", "calendar"]} />
        </>
      )}
      {slug === "vision" && (
        <>
          <Statement tag="Our vision" src="/images/stock/seedling-smart-farming.jpg" alt="A young seedling in the soil, with smart-farming icons around it" pos="50% 55%">
            <blockquote className="pc-statement-quote">{vision}</blockquote>
          </Statement>
          <h2 className="pc-h2">How we achieve our vision</h2>
          <div className="pc-grid pc-grid-3">
            {principles.map((p) => (
              <InfoCard key={p.title} {...p} icon={p.icon as IconName | undefined} />
            ))}
          </div>
        </>
      )}
      {slug === "mission" && (
        <>
          <Statement tag="Our mission" src="/images/stock/farmer-tablet.jpg" alt="A farmer checking his crop with a tablet" pos="50% 50%">
            <blockquote className="pc-statement-quote">{mission}</blockquote>
          </Statement>
          <h2 className="pc-h2">How we deliver our mission</h2>
          <div className="pc-grid pc-grid-2">
            {howWeDeliver.map((o) => (
              <InfoCard key={o.title} {...o} icon={o.icon as IconName | undefined} />
            ))}
          </div>
        </>
      )}
      {slug === "objectives" && (
        <>
        <h2 className="pc-sr">Objectives</h2>
        <PhotoStrip photos={photoSets.objectives} />
        <div className="pc-grid pc-grid-2">
          {objectives.map((o) => (
            <InfoCard key={o.title} {...o} icon={o.icon as IconName | undefined} />
          ))}
        </div>
        </>
      )}
      {slug === "governance" && (
        <>
        <h2 className="pc-sr">Governance</h2>
        <InfoRows items={governance} />
        <RelatedDocs
          place="governance"
          title="Legal framework"
          intro="The law that governs trade organisations in Pakistan."
          ids={["DL-040", "DL-039", "DL-038"]}
          notes={{
            "DL-040": "Updated version · circulated by FPCCI, 22 Sep 2025",
            "DL-039": "Notification of 26 Mar 2013",
            "DL-038": "The Trade Organizations Act, 2013 (Act II of 2013)",
          }}
        />
        </>
      )}
      {slug === "affiliations" && (
        <>
        <h2 className="pc-sr">Affiliations</h2>
        <div className="pc-grid pc-grid-2">
          {affiliations.map((g) => (
            <InfoCard key={g.title} title={g.title} text={g.text} />
          ))}
        </div>
        </>
      )}
      <AboutMore current={href} />
    </PageFrame>
  );
}
