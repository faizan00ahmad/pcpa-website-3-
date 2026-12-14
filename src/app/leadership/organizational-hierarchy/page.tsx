import type { Metadata } from "next";
import Image from "next/image";
import { FitWidth } from "@/components/FitWidth";
import { PageFrame } from "@/components/PageFrame";
import { hierarchy, type HierarchyPost } from "@/content/hierarchy";

export const metadata: Metadata = { title: "Organizational Structure" };

/** Everything is placed on a drawing this wide, as in the chart supplied by PCPA; the whole drawing then shrinks to fit the screen. */
const WIDTH = 1440;

type Box = [x: number, y: number, w: number, h: number];
const place = ([left, top, width, height]: Box) => ({ left, top, width, height });

function Card({ post, box, className = "" }: { post: HierarchyPost; box: Box; className?: string }) {
  return (
    <div className={`pc-org-card ${className}`} style={place(box)}>
      <Image className="pc-org-photo" src={post.photo} alt={post.name} width={114} height={130} sizes="57px" />
      <div className="pc-org-text">
        <span className="pc-org-role">{post.role}</span>
        <h3>{post.name}</h3>
        {post.note && <span className="pc-org-note">{post.note}</span>}
      </div>
    </div>
  );
}

const Title = ({ box, children }: { box: Box; children: string }) => (
  <h2 className="pc-org-pill" style={place(box)}>
    {children}
  </h2>
);

/* the joining lines, drawn twice: a white edge first, then the green on top */
const LINES = [
  "M720 239V289 M720 375V401 M720 487V500", // down the chain of command
  "M720 536V561 M340 569V544H1100V569", // out to the core committees
  "M340 655V700H1100V655 M720 663V757", // and back to one line
  "M720 789V825 M145 825V800H1297V825 M432 800V825 M1008 800V825", // out to the specialized committees
  "M145 933V972H1297V933 M432 933V972 M720 933V972 M1008 933V972 M720 972V1032", // and back
  "M720 1068V1113 M364 1113V1088H1076V1113", // the Secretariat
].join(" ");

/** The chart supplied by PCPA, under the same banner and tabs as the other Leadership pages. */
export default function OrganizationalHierarchyPage() {
  const { patron, chain, core, specialized, secretariat } = hierarchy;
  return (
    <PageFrame title="Organizational Structure" subtitle="Leadership • Committees • Secretariat" section="leadership" current="/leadership/organizational-hierarchy">
      <div className="pc-org-intro">
        <h2>Organizational Structure</h2>
        <p>
          PCPA’s organizational structure brings together its leadership, core committees, specialized committees and Secretariat, with clearly defined roles and responsibilities. This framework supports effective coordination, accountable decision making and dedicated service to members across
          Pakistan.
        </p>
      </div>
      <div className="pc-org">
        <FitWidth width={WIDTH} className="pc-org-chart">
          <div className="pc-org-photo-bg" aria-hidden />
          <div className="pc-org-logo" aria-hidden />
          <header className="pc-org-band">
            <p>Pakistan Crop Protection Association</p>
            <h2>Organizational Structure</h2>
            <span>Leadership • Committees • Secretariat</span>
          </header>

          <svg className="pc-org-lines" width={WIDTH} height={1232} viewBox={`0 0 ${WIDTH} 1232`} aria-hidden>
            <path d={LINES} className="is-edge" />
            <path d={LINES} />
            <path d="M348 180H508V264H716" className="is-advice-edge" />
            <path d="M348 180H508V264H716" className="is-advice" />
          </svg>

          <Card post={patron} box={[69, 137, 279, 86]} />
          <p className="pc-org-pill is-honorary" style={place([85, 229, 247, 32])}>
            Honorary Position
          </p>
          <span className="pc-org-advisory">Advisory</span>

          {chain.map((post, i) => (
            <Card key={post.role} post={post} box={[581, [153, 289, 401][i], 279, 86]} />
          ))}

          <Title box={[540, 500, 361, 36]}>Core Committees</Title>
          {core.map((post, i) => (
            // the middle card is a little larger, as in the chart
            <Card key={post.role} post={post} box={i === 1 ? [549, 561, 343, 102] : [i ? 961 : 201, 569, 279, 86]} className={i === 1 ? "is-middle" : ""} />
          ))}

          <Title box={[540, 757, 361, 32]}>Specialized Committees</Title>
          {specialized.map((post, i) => (
            <Card key={post.role} post={post} box={[12 + i * 288, 825, 264, 108]} className="is-special" />
          ))}

          <Title box={[584, 1032, 273, 36]}>Secretariat</Title>
          {secretariat.map((post, i) => (
            <Card key={post.role} post={post} box={[193 + i * 356, 1113, 343, 86]} />
          ))}
        </FitWidth>
      </div>
    </PageFrame>
  );
}
