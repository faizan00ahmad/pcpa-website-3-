import type { Metadata } from "next";
import { isoOf } from "@/lib/dates";
import { requireAdmin } from "@/lib/server/auth";
import { blockVersions } from "@/lib/server/blocks";
import { EVENTS_KEY, getEvents } from "@/lib/server/events";
import { ActionForm } from "../ActionForm";
import { AdminShell, when } from "../AdminShell";
import { restoreEvents, saveEvents } from "./actions";

export const metadata: Metadata = { title: "Meetings & Elections" };

const groups = ["Executive Committee", "Cabinet Meetings", "HR & IT Committee", "AGM / EGM", "Other Meetings"];
const docAccept = "application/pdf,.docx";

export default async function MeetingsAdmin() {
  await requireAdmin("content");
  const e = await getEvents();
  const versions = await blockVersions(EVENTS_KEY);
  const rows = (n: number, extra: number) => Array.from({ length: n + extra }, (_, i) => i);

  return (
    <AdminShell current="/admin/meetings">
      <h1>Meetings & Elections</h1>
      <p className="adm-muted">
        Shown on the Meetings and Elections pages. For a document, either choose a PDF or Word file (up to 20 MB) or type a link; a chosen file wins. Leave a row&apos;s title empty to skip it. An online meeting link is shown on the website only when you fill it in.
      </p>
      <ActionForm action={saveEvents} submit="Save meetings and elections">
        <input type="hidden" name="m_n" value={e.meetings.length + 2} />
        <input type="hidden" name="k_n" value={e.keyDates.length + 1} />
        <input type="hidden" name="s_n" value={e.electionStages.length + 1} />
        <input type="hidden" name="d_n" value={e.electionDocs.length + 1} />
        <input type="hidden" name="p_n" value={e.previousElections.length + 1} />

        <h2>Meetings register (newest first when saved)</h2>
        {rows(e.meetings.length, 2).map((i) => {
          const m = e.meetings[i];
          return (
            <fieldset key={i} className="adm-card">
              <legend>{m ? `${m.date} · ${m.title}` : "Add a meeting"}</legend>
              <label htmlFor={`m_title_${i}`}>Title</label>
              <input id={`m_title_${i}`} name={`m_title_${i}`} defaultValue={m?.title} maxLength={200} />
              <label htmlFor={`m_date_${i}`}>Date</label>
              <input id={`m_date_${i}`} name={`m_date_${i}`} type="date" defaultValue={m ? isoOf(m.date) : ""} />
              <label htmlFor={`m_group_${i}`}>Kind of meeting</label>
              <select id={`m_group_${i}`} name={`m_group_${i}`} defaultValue={m?.group ?? "Other Meetings"}>
                {groups.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
              <label htmlFor={`m_status_${i}`}>Status (for example Held, Scheduled)</label>
              <input id={`m_status_${i}`} name={`m_status_${i}`} defaultValue={m?.status ?? "Held"} maxLength={60} />
              <label htmlFor={`m_ref_${i}`}>Reference (optional, made automatically if empty)</label>
              <input id={`m_ref_${i}`} name={`m_ref_${i}`} defaultValue={m?.ref} maxLength={40} />
              <label htmlFor={`m_agenda_${i}`}>Agenda link</label>
              <input id={`m_agenda_${i}`} name={`m_agenda_${i}`} defaultValue={m?.agenda} maxLength={500} />
              <input name={`m_agenda_${i}_file`} type="file" accept={docAccept} aria-label="Or upload the agenda" />
              <label htmlFor={`m_minutes_${i}`}>Minutes link</label>
              <input id={`m_minutes_${i}`} name={`m_minutes_${i}`} defaultValue={m?.minutes} maxLength={500} />
              <input name={`m_minutes_${i}_file`} type="file" accept={docAccept} aria-label="Or upload the minutes" />
              <label htmlFor={`m_online_${i}`}>Online meeting link (optional)</label>
              <input id={`m_online_${i}`} name={`m_online_${i}`} defaultValue={m?.online} maxLength={500} />
              {m && (
                <label>
                  <input type="checkbox" name={`m_del_${i}`} /> Remove this meeting
                </label>
              )}
            </fieldset>
          );
        })}

        <h2>Key dates (newest first when saved)</h2>
        {rows(e.keyDates.length, 1).map((i) => {
          const k = e.keyDates[i];
          return (
            <fieldset key={i} className="adm-card">
              <legend>{k ? `${k.date} · ${k.title}` : "Add a key date"}</legend>
              <label htmlFor={`k_title_${i}`}>Title</label>
              <input id={`k_title_${i}`} name={`k_title_${i}`} defaultValue={k?.title} maxLength={200} />
              <label htmlFor={`k_date_${i}`}>Date</label>
              <input id={`k_date_${i}`} name={`k_date_${i}`} type="date" defaultValue={k?.sort} />
              <label htmlFor={`k_note_${i}`}>Note (optional)</label>
              <input id={`k_note_${i}`} name={`k_note_${i}`} defaultValue={k?.note} maxLength={500} />
              <label htmlFor={`k_href_${i}`}>Link to a page (optional, for example /elections)</label>
              <input id={`k_href_${i}`} name={`k_href_${i}`} defaultValue={k?.href} maxLength={300} />
              {k && (
                <label>
                  <input type="checkbox" name={`k_del_${i}`} /> Remove this date
                </label>
              )}
            </fieldset>
          );
        })}

        <h2>Election stages (in the order shown)</h2>
        {rows(e.electionStages.length, 1).map((i) => {
          const s = e.electionStages[i];
          return (
            <fieldset key={i} className="adm-card">
              <legend>{s ? s.label : "Add a stage"}</legend>
              <label htmlFor={`s_label_${i}`}>Stage</label>
              <input id={`s_label_${i}`} name={`s_label_${i}`} defaultValue={s?.label} maxLength={200} />
              <label htmlFor={`s_status_${i}`}>Status</label>
              <input id={`s_status_${i}`} name={`s_status_${i}`} defaultValue={s?.status} maxLength={60} />
              <label htmlFor={`s_date_${i}`}>Date (optional)</label>
              <input id={`s_date_${i}`} name={`s_date_${i}`} type="date" defaultValue={s ? isoOf(s.date) : ""} />
              <label>
                <input type="checkbox" name={`s_done_${i}`} defaultChecked={s?.done} /> Completed
              </label>
              {s && (
                <label>
                  <input type="checkbox" name={`s_del_${i}`} /> Remove this stage
                </label>
              )}
            </fieldset>
          );
        })}

        <h2>Election documents (in the order shown)</h2>
        {rows(e.electionDocs.length, 1).map((i) => {
          const d = e.electionDocs[i];
          return (
            <fieldset key={i} className="adm-card">
              <legend>{d ? d.title : "Add a document"}</legend>
              <label htmlFor={`d_title_${i}`}>Title</label>
              <input id={`d_title_${i}`} name={`d_title_${i}`} defaultValue={d?.title} maxLength={200} />
              <label htmlFor={`d_status_${i}`}>Status (for example Published, Not published online)</label>
              <input id={`d_status_${i}`} name={`d_status_${i}`} defaultValue={d?.status} maxLength={60} />
              <label htmlFor={`d_file_${i}`}>Link (empty if not published online)</label>
              <input id={`d_file_${i}`} name={`d_file_${i}`} defaultValue={d?.file} maxLength={500} />
              <input name={`d_file_${i}_file`} type="file" accept={docAccept} aria-label="Or upload the document" />
              {d && (
                <label>
                  <input type="checkbox" name={`d_del_${i}`} /> Remove this document
                </label>
              )}
            </fieldset>
          );
        })}

        <h2>Previous elections</h2>
        {rows(e.previousElections.length, 1).map((i) => {
          const p = e.previousElections[i];
          return (
            <fieldset key={i} className="adm-card">
              <legend>{p ? p.cycle : "Add a cycle"}</legend>
              <label htmlFor={`p_cycle_${i}`}>Cycle (for example 2020-21; empty removes it)</label>
              <input id={`p_cycle_${i}`} name={`p_cycle_${i}`} defaultValue={p?.cycle} maxLength={40} />
              <label htmlFor={`p_docs_${i}`}>Documents, one per line: Title | link</label>
              <textarea id={`p_docs_${i}`} name={`p_docs_${i}`} rows={5} defaultValue={p?.docs.map((d) => `${d.title} | ${d.file}`).join("\n")} />
            </fieldset>
          );
        })}
      </ActionForm>

      {versions.length > 0 && (
        <section className="adm-card">
          <h2>Earlier versions</h2>
          <p className="adm-muted">Put back an earlier saved version. The current one is kept as a version too.</p>
          {versions.map((v) => (
            <form key={v.id} action={restoreEvents}>
              <input type="hidden" name="id" value={v.id} />
              <button type="submit" className="adm-btn adm-btn-quiet">
                Restore {when(v.at)}
              </button>
            </form>
          ))}
        </section>
      )}
    </AdminShell>
  );
}
