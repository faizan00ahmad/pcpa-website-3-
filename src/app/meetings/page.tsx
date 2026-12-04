import type { Metadata } from "next";
import Link from "next/link";
import { PageFrame } from "@/components/PageFrame";
import { MeetingsCentre } from "@/features/MeetingsCentre";
import { getEvents } from "@/lib/server/events";
import { withoutPastLinks } from "@/lib/dates";
import { Icon } from "@/components/Icon";
import { RelatedDocs } from "@/components/RelatedDocs";

export const metadata: Metadata = { title: "Meetings" };

export default async function MeetingsPage() {
  const { keyDates, meetings } = await getEvents();
  return (
    <PageFrame title="Meetings" subtitle="Notices, agendas and minutes" section="meetings" current="/meetings">
      <h2 className="pc-h2">Key dates</h2>
      <ol className="pc-timeline">
        {keyDates.map((k) => (
          <li key={k.sort}>
            <time dateTime={k.sort}>{k.date}</time>
            <div>
              <strong>{k.href ? <Link href={k.href}>{k.title}</Link> : k.title}</strong>
              {k.note && <p className="pc-muted">{k.note}</p>}
            </div>
          </li>
        ))}
      </ol>
      <h2 className="pc-h2">Meetings register</h2>
      <MeetingsCentre rows={withoutPastLinks(meetings)} />
      <RelatedDocs place="meetings" title="Meeting documents" />
      <p className="pc-muted">
        <Icon name="vote" size={16} /> Looking for election documents? See <Link className="pc-link" href="/elections">Elections</Link>.
      </p>
    </PageFrame>
  );
}
