import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { Notice } from "@/components/blocks";
import { Icon } from "@/components/Icon";
import { ProfileCards } from "@/components/ProfileCards";
import { chiefCoordinator } from "@/content/committees";
import { photoOf } from "@/content/member-photos";

export const metadata: Metadata = { title: "Regional Coordinators" };

export default function RegionalCoordinatorsPage() {
  const { person, text } = chiefCoordinator;
  return (
    <PageFrame title="Regional Coordinators" subtitle="Term 2026-28" section="leadership" current="/leadership/committees">
      <p>
        <Link href="/leadership/committees" className="pc-link pc-com-back">
          <Icon name="arrow" size={14} /> All committees
        </Link>
      </p>
      <p className="pc-lead">{text}</p>
      <h2 className="pc-h2">Chief Coordinator</h2>
      <ProfileCards large label="Chief Coordinator" items={[{ name: person.name, role: "Chief Coordinator", lines: [person.company, person.area ?? ""].filter(Boolean), photo: photoOf(person.name, person.company) }]} />
      <h2 className="pc-h2">Regional Coordinators</h2>
      <Notice>The names of the Regional Coordinators will be published here.</Notice>
    </PageFrame>
  );
}
