import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { InfoCard } from "@/components/blocks";
import { InfoRows } from "@/components/AboutBits";
import { getPages } from "@/lib/server/pages";
import { Icon, type IconName } from "@/components/Icon";
import Image from "next/image";

export const metadata: Metadata = { title: "About PCPA" };


/** Wide photo band with a short caption, used to break up the page and back the text with real people and places. */
function Band({ src, alt, caption, pos = "50% 50%", priority = false, tall = false }: { src: string; alt: string; caption: string; pos?: string; priority?: boolean; tall?: boolean }) {
  return (
    <figure className={`pc-band${tall ? " pc-band-tall" : ""}`}>
      <Image src={src} alt={alt} fill sizes="(max-width:900px) 100vw, 1000px" style={{ objectPosition: pos }} priority={priority} />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

export default async function AboutPage() {
  const { governance, intro, vision, mission, whatWeDo } = await getPages();
  return (
    <PageFrame title="About PCPA" subtitle="Who we are and what we do" section="about" current="/about">
      <p className="pc-lead">{intro}</p>
      <Band src="/images/about/secretariat-front-2026.jpg" alt="Front view of the PCPA Secretariat building at the Industrial Estate, Multan" caption="The PCPA Secretariat, Industrial Estate, Multan" pos="50% 50%" priority tall />
      <div className="pc-grid pc-grid-2">
        <div className="pc-card">
          <h2 className="pc-h3">Vision</h2>
          <p>{vision}</p>
          <Link className="pc-link" href="/about/vision">
            Read more <Icon name="arrow" size={14} />
          </Link>
        </div>
        <div className="pc-card">
          <h2 className="pc-h3">Mission</h2>
          <p>{mission}</p>
          <Link className="pc-link" href="/about/mission">
            Read more <Icon name="arrow" size={14} />
          </Link>
        </div>
      </div>
      <Band src="/images/farm/farmer-spraying-rows-2.jpg" alt="A farmer with a backpack sprayer walking between rows of a young green crop" caption="Protecting crops, responsibly" pos="50% 70%" />
      <h2 className="pc-h2">What we do</h2>
      <div className="pc-grid pc-grid-2">
        {whatWeDo.map((o) => (
          <InfoCard key={o.title} {...o} icon={o.icon as IconName | undefined} />
        ))}
      </div>
      <Band src="/images/slider/slide-07.jpg" alt="PCPA office bearers presenting a shield to a guest at an exhibition" caption="Working with members, partners and officials" pos="50% 40%" />
      <h2 className="pc-h2">How PCPA is governed</h2>
      <InfoRows items={governance} />
      <p>
        <Link className="pc-link" href="/about/governance">
          Read more about governance <Icon name="arrow" size={14} />
        </Link>
      </p>
    </PageFrame>
  );
}
