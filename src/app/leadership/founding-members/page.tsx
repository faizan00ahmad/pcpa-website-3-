import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { foundingMembers } from "@/content/founding-members";

export const metadata: Metadata = { title: "Founding Members" };

/** Laid out as the design supplied by PCPA: its own centred heading (no photo banner), then five cards to a row. */
export default function FoundingMembersPage() {
  return (
    <div className="pc-founders">
      <div className="pc-wrap">
        <p className="pc-founders-back">
          <Link href="/about/history">← PCPA History</Link>
        </p>
        <header className="pc-founders-head">
          <p className="pc-founders-eyebrow">Founding Members</p>
          <h1>Their Vision. Our Foundation.</h1>
          <p className="pc-founders-sub">With profound gratitude, we honour the people who established PCPA.</p>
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
