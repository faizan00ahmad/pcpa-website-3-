"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/Icon";
import { statusesFor } from "@/features/statuses";
import { trackReference, type TrackResult } from "@/features/submit";
import { readStore } from "@/lib/util";
import { RECORDS_KEY, type StoredRecord } from "./RequestForm";

type Found = Extract<TrackResult, { ref: string }>;

/** Looks up a reference number on the server; the email or mobile used on the form must match. */
export function Tracker() {
  const [records, setRecords] = useState<StoredRecord[]>([]);
  const [ref, setRef] = useState("");
  const [contact, setContact] = useState("");
  const [found, setFound] = useState<Found | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => setRecords(readStore<StoredRecord[]>(RECORDS_KEY, []).filter((r) => r.kind === "Complaint" || r.kind === "Suggestion")), []);

  async function search(r: string, c: string) {
    setBusy(true);
    setError("");
    setFound(null);
    try {
      const res = await trackReference(r, c);
      if ("error" in res) setError(res.error);
      else setFound(res);
    } catch {
      setError("The status could not be checked just now. Please try again.");
    }
    setBusy(false);
  }

  const stages = found ? statusesFor(found.kind) : [];
  const idx = found ? Math.max(0, stages.indexOf(found.status)) : 0;

  return (
    <div>
      <p className="pc-note pc-track-note">
        <Icon name="info" size={18} /> Enter the reference number of your complaint or suggestion and the email address or mobile number you gave on the form. You can check from any phone or computer.
      </p>
      <form
        className="pc-card pc-form"
        onSubmit={(e) => {
          e.preventDefault();
          search(ref, contact);
        }}
        aria-label="Track a reference"
      >
        <h2 className="pc-h3">Track your complaint / suggestion</h2>
        <div className="pc-field">
          <label htmlFor="track-ref">Reference number</label>
          <input id="track-ref" className="pc-input" value={ref} onChange={(e) => setRef(e.target.value)} placeholder="PCPA-CMP-2026-123456 or PCPA-SUG-2026-123456" required />
        </div>
        <div className="pc-field">
          <label htmlFor="track-contact">Email or mobile used on the form</label>
          <input id="track-contact" className="pc-input" value={contact} onChange={(e) => setContact(e.target.value)} required />
        </div>
        <div className="pc-actions">
          <button className="pc-btn pc-btn-primary" type="submit" disabled={busy}>
            {busy ? "Checking…" : "Track"}
          </button>
        </div>
        {error && (
          <p className="pc-alert" role="alert">
            {error}
          </p>
        )}
      </form>

      {found && (
        <div className="pc-card pc-track" role="status">
          <h3 className="pc-h3">
            {found.kind} · <span className="pc-mono">{found.ref}</span>
          </h3>
          <p className="pc-muted">
            {found.summary} — received {new Date(found.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · Status: <strong>{found.status}</strong>
          </p>
          <ol className="pc-stepper">
            {stages.map((s, i) => (
              <li key={s} className={i < idx ? "done" : i === idx ? "current" : ""}>
                <span className="pc-dot">{i < idx ? <Icon name="check" size={12} /> : i + 1}</span>
                <span>{s}</span>
              </li>
            ))}
          </ol>
          {found.reply && (
            <p className="pc-note">
              <Icon name="info" size={16} /> <span>Message from the Secretariat: {found.reply}</span>
            </p>
          )}
        </div>
      )}

      {records.length > 0 && (
        <div className="pc-card">
          <h3 className="pc-h3">Submitted from this device</h3>
          <ul className="pc-list">
            {records.slice(0, 8).map((r) => (
              <li key={r.ref}>
                <button
                  type="button"
                  className="pc-link-btn"
                  onClick={() => {
                    setRef(r.ref);
                    setContact(r.contact ?? "");
                    if (r.contact) search(r.ref, r.contact);
                  }}
                >
                  <span className="pc-mono">{r.ref}</span> — {r.kind}: {r.summary}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
