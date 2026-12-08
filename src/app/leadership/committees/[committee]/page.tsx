import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageFrame } from "@/components/PageFrame";
import { Notice } from "@/components/blocks";
import { Icon } from "@/components/Icon";
import { ProfileCards, type Profile } from "@/components/ProfileCards";
import type { CommitteeMember } from "@/content/committees";
import { portraitOf, type Portrait } from "@/lib/committees";
import { termLabel } from "@/lib/dates";
import { getCommittees } from "@/lib/server/committees";
import { getLeadership } from "@/lib/server/leadership";

type Props = { params: Promise<{ committee: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { committee } = await params;
  return { title: (await getCommittees()).committees.find((c) => c.slug === committee)?.name ?? "Committee" };
}

const profile = (portraits: Portrait[], m: CommitteeMember, role?: string): Profile => ({
  name: m.name,
  role,
  lines: [m.company, m.area].filter((x): x is string => Boolean(x)),
  photo: m.photo ?? portraitOf(portraits, m.name, m.company),
});

export default async function CommitteePage({ params }: Props) {
  const { committee } = await params;
  const [{ committees, portraits }, { term }] = await Promise.all([getCommittees(), getLeadership()]);
  const c = committees.find((x) => x.slug === committee);
  if (!c) notFound();

  const leads = [...(c.convener ? [profile(portraits, c.convener, "Convener")] : []), ...(c.coConvener ? [profile(portraits, c.coConvener, "Co-Convener")] : [])];

  return (
    <PageFrame title={c.name} subtitle={`Term ${termLabel(term)}`} section="leadership" current={c.group === "main" ? "/leadership/core-committees" : "/leadership/specialized-committees"}>
      <p>
        <Link href={c.group === "main" ? "/leadership/core-committees" : "/leadership/specialized-committees"} className="pc-link pc-com-back">
          <Icon name="arrow" size={14} /> {c.group === "main" ? "Core Committees" : "Specialized Committees"}
        </Link>
      </p>
      {c.purpose && <p className="pc-lead">{c.purpose}</p>}

      {leads.length > 0 ? (
        <>
          <h2 className="pc-h2">Leading the committee</h2>
          <ProfileCards large label="Conveners" items={leads} />
        </>
      ) : (
        <Notice>The convener and members of this committee will be published here.</Notice>
      )}

      {c.members.length > 0 && (
        <>
          <h2 className="pc-h2">
            Members <span className="pc-muted">({c.members.length})</span>
          </h2>
          <ProfileCards label="Members" items={c.members.map((m) => profile(portraits, m))} />
        </>
      )}
      {c.note && <Notice>{c.note}</Notice>}
    </PageFrame>
  );
}
