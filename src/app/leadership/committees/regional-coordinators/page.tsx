import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { Notice } from "@/components/blocks";
import { Icon } from "@/components/Icon";
import { ProfileCards } from "@/components/ProfileCards";
import type { CommitteeMember } from "@/content/committees";
import { portraitOf } from "@/lib/committees";
import { termLabel } from "@/lib/dates";
import { getCommittees } from "@/lib/server/committees";
import { getLeadership } from "@/lib/server/leadership";

export const metadata: Metadata = { title: "Regional Coordinators" };

export default async function RegionalCoordinatorsPage() {
  const [{ chief, regional, portraits }, { term }] = await Promise.all([getCommittees(), getLeadership()]);
  const { person, text } = chief;
  const profile = (m: CommitteeMember, role?: string) => ({ name: m.name, role, lines: [m.company, m.area ?? ""].filter(Boolean), photo: portraitOf(portraits, m.name, m.company) });
  return (
    <PageFrame title="Regional Coordinators" subtitle={`Term ${termLabel(term)}`} section="leadership" current="/leadership/committees">
      <p>
        <Link href="/leadership/committees" className="pc-link pc-com-back">
          <Icon name="arrow" size={14} /> All committees
        </Link>
      </p>
      <p className="pc-lead">{text}</p>
      <h2 className="pc-h2">Chief Coordinator</h2>
      <ProfileCards large label="Chief Coordinator" items={[profile(person, "Chief Coordinator")]} />
      <h2 className="pc-h2">Regional Coordinators</h2>
      {regional.length ? <ProfileCards label="Regional Coordinators" items={regional.map((m) => profile(m))} /> : <Notice>The names of the Regional Coordinators will be published here.</Notice>}
    </PageFrame>
  );
}
