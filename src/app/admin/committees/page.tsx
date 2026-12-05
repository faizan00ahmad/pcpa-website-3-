/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { formatPeople } from "@/lib/committees";
import { requireAdmin } from "@/lib/server/auth";
import { COMMITTEES_KEY, getCommittees } from "@/lib/server/committees";
import { ActionForm } from "../ActionForm";
import { AdminShell } from "../AdminShell";
import { Versions } from "../Versions";
import { restoreCommittees, saveCommittees } from "./actions";

export const metadata: Metadata = { title: "Committees" };

const icons = ["users", "rs", "scale", "stack", "shield", "building"];

export default async function CommitteesAdmin() {
  await requireAdmin("content");
  const d = await getCommittees();
  const rows = d.committees.length + 1;
  const portraitRows = d.portraits.length + 3;

  return (
    <AdminShell current="/admin/committees">
      <h1>Committees</h1>
      <p className="adm-muted">Write each person as <b>Name | Company | City</b> (the city is optional), one person per line. Phone numbers and personal emails should not be entered: everything here is public.</p>
      <ActionForm action={saveCommittees} submit="Save committees">
        <input type="hidden" name="c_n" value={rows} />
        {Array.from({ length: rows }, (_, i) => {
          const c = d.committees[i];
          return (
            <fieldset key={c?.slug ?? "new"} className="adm-card">
              <legend>{c ? c.name : "Add a committee"}</legend>
              <input type="hidden" name={`c_slug_${i}`} value={c?.slug ?? ""} />
              <label htmlFor={`c_name_${i}`}>Name</label>
              <input id={`c_name_${i}`} name={`c_name_${i}`} defaultValue={c?.name} maxLength={200} />
              <label htmlFor={`c_group_${i}`}>Group</label>
              <select id={`c_group_${i}`} name={`c_group_${i}`} defaultValue={c?.group ?? "other"}>
                <option value="main">Main committee</option>
                <option value="other">Other approved committee</option>
              </select>
              <label htmlFor={`c_icon_${i}`}>Icon</label>
              <select id={`c_icon_${i}`} name={`c_icon_${i}`} defaultValue={c?.icon ?? "users"}>
                {icons.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <label htmlFor={`c_purpose_${i}`}>Description</label>
              <textarea id={`c_purpose_${i}`} name={`c_purpose_${i}`} rows={3} defaultValue={c?.purpose} maxLength={2000} />
              <label htmlFor={`c_convener_${i}`}>Convener</label>
              <input id={`c_convener_${i}`} name={`c_convener_${i}`} defaultValue={c?.convener ? formatPeople([c.convener]) : ""} maxLength={400} />
              <label htmlFor={`c_co_${i}`}>Co-Convener</label>
              <input id={`c_co_${i}`} name={`c_co_${i}`} defaultValue={c?.coConvener ? formatPeople([c.coConvener]) : ""} maxLength={400} />
              <label htmlFor={`c_members_${i}`}>Members</label>
              <textarea id={`c_members_${i}`} name={`c_members_${i}`} rows={Math.min(14, (c?.members.length ?? 2) + 2)} defaultValue={c ? formatPeople(c.members) : ""} />
              <label htmlFor={`c_note_${i}`}>Note shown under the members (optional)</label>
              <input id={`c_note_${i}`} name={`c_note_${i}`} defaultValue={c?.note} maxLength={500} />
              <label htmlFor={`c_doc_${i}`}>Announcement letter: document reference, for example DL-042 (optional)</label>
              <input id={`c_doc_${i}`} name={`c_doc_${i}`} defaultValue={c?.doc} maxLength={20} />
              {c && (
                <label>
                  <input type="checkbox" name={`c_del_${i}`} /> Remove this committee
                </label>
              )}
            </fieldset>
          );
        })}

        <fieldset className="adm-card">
          <legend>Coordinators</legend>
          <label htmlFor="chief">Chief Coordinator</label>
          <input id="chief" name="chief" defaultValue={formatPeople([d.chief.person])} maxLength={400} />
          <label htmlFor="chief_text">What the Chief Coordinator does</label>
          <textarea id="chief_text" name="chief_text" rows={2} defaultValue={d.chief.text} maxLength={600} />
          <label htmlFor="regional">Regional Coordinators, one per line: Name | Company | City or region | Mobile | Title on the card | Designation</label>
          <textarea id="regional" name="regional" rows={6} defaultValue={formatPeople(d.regional)} />
          <label htmlFor="notice">Notice under the committee list</label>
          <textarea id="notice" name="notice" rows={2} defaultValue={d.notice} maxLength={600} />
        </fieldset>

        <fieldset className="adm-card">
          <legend>Portraits (committees and Executive Committee)</legend>
          <p className="adm-muted">Add a picture for a person whose card shows initials, or replace one. The name and company must be written as they are on the lists.</p>
          <input type="hidden" name="p_n" value={portraitRows} />
          {Array.from({ length: portraitRows }, (_, i) => {
            const p = d.portraits[i];
            return (
              <fieldset key={p?.photo ?? `new-${i}`} className="adm-card">
                <legend>{p ? p.name : "Add a portrait"}</legend>
                <input type="hidden" name={`p_keep_${i}`} value={p?.photo ?? ""} />
                {p && <img className="adm-preview" src={p.photo} alt={p.name} />}
                <label htmlFor={`p_name_${i}`}>Name</label>
                <input id={`p_name_${i}`} name={`p_name_${i}`} defaultValue={p?.name} maxLength={200} />
                <label htmlFor={`p_company_${i}`}>Company</label>
                <input id={`p_company_${i}`} name={`p_company_${i}`} defaultValue={p?.company} maxLength={200} />
                <label htmlFor={`p_file_${i}`}>Picture (JPG, PNG or WebP, up to 5 MB)</label>
                <input id={`p_file_${i}`} name={`p_file_${i}`} type="file" accept="image/jpeg,image/png,image/webp" />
                {p && (
                  <label>
                    <input type="checkbox" name={`p_del_${i}`} /> Remove this portrait
                  </label>
                )}
              </fieldset>
            );
          })}
        </fieldset>
      </ActionForm>
      <Versions block={COMMITTEES_KEY} action={restoreCommittees} />
    </AdminShell>
  );
}
