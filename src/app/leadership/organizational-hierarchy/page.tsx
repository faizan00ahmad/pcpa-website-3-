import type { Metadata } from "next";
import Image from "next/image";
import { FitWidth } from "@/components/FitWidth";
import { PageFrame } from "@/components/PageFrame";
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

/** A line that splits into branches (or, upside down, joins them again). */
const Fork = ({ width, join = false }: { width: "core" | "five"; join?: boolean }) => <div className={`pc-org-fork is-${width}${join ? " is-join" : ""}`} aria-hidden />;

/** The chart supplied by PCPA, under the same banner and tabs as the other Leadership pages; a phone shows the same chart, shrunk to fit. */
export default function OrganizationalHierarchyPage() {
  const { patron, chain, core, specialized, technical, secretariat, duties } = hierarchy;
  const [chairman, ...below] = chain;
  return (
    <PageFrame title="Organizational Hierarchy" subtitle="Leadership • Committees • Secretariat" section="leadership" current="/leadership/organizational-hierarchy">
      <div className="pc-org">
        <FitWidth width={1040} className="pc-org-chart">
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
          <Fork width="five" />
          <div className="pc-org-row is-special">
            {[...specialized, ...technical].map((post) => (
              <Card key={post.role} post={post} />
            ))}
          </div>
          <Fork width="five" join />

          <h2 className="pc-org-section">Secretariat</h2>
          <div className="pc-org-row is-secretariat">
            {secretariat.map((post) => (
              <Card key={post.role} post={post} />
            ))}
          </div>
          <p className="pc-org-duties">{duties.join(" • ")}</p>
        </FitWidth>
      </div>
    </PageFrame>
  );
}
