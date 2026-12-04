import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageFrame } from "@/components/PageFrame";
import { Notice } from "@/components/blocks";
import { Icon } from "@/components/Icon";
import { Tracker } from "@/features/Tracker";
import { complaintStatuses } from "@/content/membership";
import { getPages } from "@/lib/server/pages";

const pages: Record<string, string> = { track: "Track", guidelines: "Guidelines" };

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: pages[slug] ?? "Complaints" };
}

export default async function ComplaintsSub({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "suggestion") redirect("/complaints?type=suggestion"); // suggestions now share the complaint form
  if (!pages[slug]) notFound();
  const { guidelines } = await getPages();
  return (
    <PageFrame title={pages[slug]} subtitle="Complaints & Suggestions" section="complaints" current={`/complaints/${slug}`}>
      {slug === "track" && <Tracker />}
      {slug === "guidelines" && (
        <>
          <ul className="pc-checks">
            {guidelines.map((t) => (
              <li key={t}>
                <Icon name="check" size={18} /> {t}
              </li>
            ))}
          </ul>
          <h2 className="pc-h2">Status stages</h2>
          <ol className="pc-stepper">
            {complaintStatuses.map((s, i) => (
              <li key={s}>
                <span className="pc-dot">{i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </PageFrame>
  );
}
