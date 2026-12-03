"use client";

import { useState } from "react";
import { Icon } from "@/components/Icon";
import { meetingTabs, type MeetingRow } from "@/content/events";

/** Tabbed meetings register. Only published records are listed; empty tabs say so honestly. */
export function MeetingsCentre({ rows }: { rows: MeetingRow[] }) {
  const [tab, setTab] = useState<(typeof meetingTabs)[number]>("EC Meetings");
  const list = rows.filter((r) => (r.group === "Executive Committee") === (tab === "EC Meetings"));
  return (
    <div>
      <div className="pc-tabs" role="tablist" aria-label="Meeting categories">
        {meetingTabs.map((t) => (
          <button key={t} role="tab" id={`tab-${t.replace(/\s+/g, "-")}`} aria-selected={tab === t} aria-controls="meetings-panel" className={`pc-tab${tab === t ? " active" : ""}`} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
      </div>
      <div id="meetings-panel" role="tabpanel" aria-labelledby={`tab-${tab.replace(/\s+/g, "-")}`} className="pc-table-wrap" tabIndex={0} aria-label="Meetings table">
        <table className="pc-table">
          <thead>
            <tr>
              <th>Ref.</th>
              <th>Date</th>
              <th>Meeting</th>
              <th>Agenda</th>
              <th>Minutes</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {list.map((m) => (
              <tr key={m.ref}>
                <td className="pc-mono">{m.ref}</td>
                <td>{m.date}</td>
                <td className="pc-strong">
                  {m.title}
                  {m.online && (
                    <>
                      {" "}
                      <a href={m.online} target="_blank" rel="noopener noreferrer">
                        Join online
                      </a>
                    </>
                  )}
                </td>
                <td>{m.agenda ? <a href={m.agenda}>Agenda</a> : "—"}</td>
                <td>{m.minutes ? <a href={m.minutes}>Minutes</a> : "—"}</td>
                <td>
                  <span className="pc-badge pc-badge-ok">{m.status}</span>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={6} className="pc-empty-cell">
                  No {tab === "EC Meetings" ? "Executive Committee meeting" : "other meeting"} records have been published online yet. Contact the Secretariat for copies.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="pc-note">
        <Icon name="info" size={16} /> Confidential working papers are not published.
      </p>
    </div>
  );
}
