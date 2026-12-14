import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { hierarchy, type HierarchyPost } from "@/content/hierarchy";

export const metadata: Metadata = { title: "Organizational Hierarchy" };

function Card({ post, className = "" }: { post: HierarchyPost; className?: string }) {
  return (
    <div className={`pc-org-card ${className}`}>
      <Image className="pc-org-photo" src={post.photo} alt={post.name} width={132} height={150} sizes="66px" />
      <div className="pc-org-text">
        <span className="pc-org-role">{post.role}</span>
        <h3>{post.name}</h3>
        {post.note && <span className="pc-org-note">{post.note}</span>}
      </div>
    </div>
  );
}

/** A line that splits into branches (or, upside down, joins them again). Hidden on phones. */
const Fork = ({ width, join = false }: { width: "core" | "three" | "two"; join?: boolean }) => <div className={`pc-org-fork is-${width}${join ? " is-join" : ""}`} aria-hidden />;

/** Laid out as the chart supplied by PCPA; on a phone the same order runs down the screen. */
export default function OrganizationalHierarchyPage() {
  const { patron, chain, core, specialized, technical, secretariat, duties } = hierarchy;
  const [chairman, ...below] = chain;
  return (
    <div className="pc-org">
      <header className="pc-org-head">
        <div className="pc-wrap">
          <p className="pc-org-brand">Pakistan Crop Protection Association</p>
          <h1>Organizational Hierarchy</h1>
          <p className="pc-org-tag">Leadership • Committees • Secretariat</p>
        </div>
      </header>

      <div className="pc-wrap">
        <p className="pc-org-back">
          <Link href="/leadership/cabinet">← Leadership</Link>
        </p>
        <div className="pc-org-chart">
          <div className="pc-org-top">
            <div className="pc-org-patron">
              <Card post={patron} />
              <p>Honorary Position</p>
            </div>
            <span className="pc-org-advisory">Advisory</span>
            <Card post={chairman} className="pc-org-chairman" />
          </div>
          {below.map((post) => (
            <div key={post.role} className="pc-org-step">
              <Card post={post} />
            </div>
          ))}

          <Fork width="core" />
          <div className="pc-org-row is-core">
            {core.map((post) => (
              <Card key={post.role} post={post} />
            ))}
          </div>
          <Fork width="core" join />

          <h2 className="pc-org-section">Specialized Committees</h2>
          <Fork width="three" />
          <div className="pc-org-special">
            <div className="pc-org-row">
              {specialized.map((post) => (
                <Card key={post.role} post={post} />
              ))}
            </div>
            <Fork width="two" />
            <div className="pc-org-row is-sub">
              {technical.map((post) => (
                <Card key={post.role} post={post} />
              ))}
            </div>
          </div>
          <Fork width="two" join />

          <h2 className="pc-org-section">Secretariat</h2>
          <div className="pc-org-row is-secretariat">
            {secretariat.map((post) => (
              <Card key={post.role} post={post} />
            ))}
          </div>
          <p className="pc-org-duties">{duties.join(" • ")}</p>
        </div>
      </div>
    </div>
  );
}
