import type { Metadata } from "next";
import Image from "next/image";
import { PageFrame } from "@/components/PageFrame";
import { foundingMembers } from "@/content/founding-members";

export const metadata: Metadata = { title: "Founding Members" };

/** For members whose picture has not been supplied: the first letters of the name, without titles. */
const initials = (name: string) =>
  name
    .replace(/\(.*?\)|\b(Chaudhary|Engr\.|Col\.)/g, "")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("");

/** The same banner, tabs and card style as Former Chairmen; four cards to a row, two on a phone. */
export default function FoundingMembersPage() {
  return (
    <PageFrame title="Founding Members" subtitle="This page is dedicated to the founding members of PCPA." section="leadership" current="/leadership/founding-members">
      <div className="pc-founders">
        <h2 className="pc-founders-h">Founding Members Wall</h2>
        <p className="pc-founders-tag">Their Vision. Our Foundation. An Enduring Legacy.</p>
        <p className="pc-founders-sub">
          With profound gratitude, PCPA honours the founding members whose vision and leadership brought the industry together and established the foundations of the Association. Their commitment created a lasting platform for representation, collaboration and progress within Pakistan’s crop
          protection sector.
        </p>
        <p className="pc-founders-sub">This wall records their contribution to PCPA’s history and development. We honour the legacy of those who have passed away and value the continued guidance of the founding members who remain with us.</p>
        <ul className="pc-founders-grid">
          {foundingMembers.map((m) => (
            <li key={m.name} className="pc-founder">
              <span className="pc-founder-photo">
                {m.photo ? <Image src={m.photo.src} alt={m.name} width={m.photo.w} height={m.photo.h} unoptimized /> : <b aria-hidden>{initials(m.name)}</b>}
              </span>
              <h3>{m.name}</h3>
              <p>Founding Member</p>
            </li>
          ))}
        </ul>
      </div>
    </PageFrame>
  );
}
