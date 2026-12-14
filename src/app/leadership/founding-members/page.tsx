import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { foundingMembers } from "@/content/founding-members";

export const metadata: Metadata = { title: "Founding Members" };

/** Laid out as the design supplied by PCPA: its own centred heading (no photo banner), then four cards to a row. */
export default function FoundingMembersPage() {
  return (
    <div className="pc-founders">
      <div className="pc-wrap">
        <p className="pc-founders-back">
          <Link href="/about/history">← PCPA History</Link>
        </p>
        <header className="pc-founders-head">
          <h1>Founding Members Wall</h1>
          <p className="pc-founders-tag">Their Vision. Our Foundation. An Enduring Legacy.</p>
          <p className="pc-founders-sub">
            With profound gratitude, PCPA honours the founding members whose vision and leadership brought the industry together and established the foundations of the Association. Their commitment created a lasting platform for representation, collaboration and progress within Pakistan’s crop
            protection sector.
          </p>
          <p className="pc-founders-sub">This wall records their contribution to PCPA’s history and development. We honour the legacy of those who have passed away and value the continued guidance of the founding members who remain with us.</p>
        </header>
        <ul className="pc-founders-grid">
          {foundingMembers.map((m) => (
            <li key={m.name} className={m.photo ? "pc-founder has-photo" : "pc-founder"}>
              {m.photo && (
                <span className="pc-founder-photo">
                  <Image src={m.photo.src} alt={m.name} width={m.photo.w} height={m.photo.h} unoptimized />
                </span>
              )}
              <h2>{m.name}</h2>
              <p>Founding Member</p>
            </li>
          ))}
        </ul>
        <p className="pc-founders-foot">
          <span>PCPA · Pakistan Crop Protection Association</span>
          <span>Their vision. Our enduring gratitude.</span>
        </p>
      </div>
    </div>
  );
}
