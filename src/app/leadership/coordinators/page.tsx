import type { Metadata } from "next";
import { PageFrame } from "@/components/PageFrame";
import { Notice } from "@/components/blocks";
import { ProfileCards } from "@/components/ProfileCards";
import type { CommitteeMember } from "@/content/committees";
import { portraitOf } from "@/lib/committees";
import { termLabel } from "@/lib/dates";
import { getCommittees } from "@/lib/server/committees";
import { getLeadership } from "@/lib/server/leadership";

export const metadata: Metadata = { title: "PCPA Coordinators" };

export default async function CoordinatorsPage() {
  const [{ chief, regional, portraits }, { term }] = await Promise.all([getCommittees(), getLeadership()]);
  const { person, text } = chief;
  const profile = (m: CommitteeMember, role = m.title) => ({
    name: m.name,
    role,
    // a title such as "Regional Coordinator - Quetta (Balochistan)" already says the region, so the city line is left out
    lines: [[m.post, m.company].filter(Boolean).join(", "), m.title ? "" : (m.area ?? "")].filter(Boolean),
    photo: m.photo ?? portraitOf(portraits, m.name, m.company),
    mobile: m.mobile,
  });
  return (
    <PageFrame title="PCPA Coordinators" subtitle={`Term ${termLabel(term)}`} section="leadership" current="/leadership/coordinators">
      <p className="pc-lead">{text}</p>
      <h2 className="pc-h2">Chief Coordinator</h2>
      <ProfileCards large showMobile label="Chief Coordinator" items={[profile(person, "Chief Coordinator")]} />
      <h2 className="pc-h2">Regional Coordinators</h2>
      {regional.length ? <ProfileCards label="Regional Coordinators" showMobile items={regional.map((m) => profile(m))} /> : <Notice>The names of the Regional Coordinators will be published here.</Notice>}
    </PageFrame>
  );
}
