/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { blockVersions } from "@/lib/server/blocks";
import { getLeadership, LEADERSHIP_KEY } from "@/lib/server/leadership";
import { ActionForm } from "../ActionForm";
import { AdminShell, when } from "../AdminShell";
import { restoreLeadership, saveLeadership } from "./actions";

export const metadata: Metadata = { title: "Leadership" };

const EXTRA_ROWS = 2;
const accept = "image/jpeg,image/png,image/webp";

export default async function LeadershipAdmin() {
  await requireAdmin("content");
  const { cabinet, formerChairmen, term } = await getLeadership();
  const versions = await blockVersions(LEADERSHIP_KEY);
  const cabRows = cabinet.length + EXTRA_ROWS;
  const chRows = formerChairmen.length + EXTRA_ROWS;

  return (
    <AdminShell current="/admin/leadership">
      <h1>Leadership</h1>
      <p className="adm-muted">Cabinet and former chairmen shown on the website. The first Cabinet member is shown as the current Chairman. Executive Committee and committees are not editable here yet.</p>
      <ActionForm action={saveLeadership} submit="Save leadership">
        <input type="hidden" name="cab_n" value={cabRows} />
        <input type="hidden" name="ch_n" value={chRows} />

        <section className="adm-card">
          <h2>Current term</h2>
          <label htmlFor="term_from">From (year)</label>
          <input id="term_from" name="term_from" type="number" min={1900} max={2100} defaultValue={term.from} required />
          <label htmlFor="term_to">To (year)</label>
          <input id="term_to" name="term_to" type="number" min={1900} max={2100} defaultValue={term.to} required />
        </section>

        <h2>Cabinet (in the order shown)</h2>
        {Array.from({ length: cabRows }, (_, i) => {
          const p = cabinet[i];
          return (
            <fieldset key={i} className="adm-card">
              <legend>{p ? `${i + 1}. ${p.name}` : "Add a person"}</legend>
              <input type="hidden" name={`cab_keep_${i}`} value={p?.image ?? ""} />
              <label htmlFor={`cab_name_${i}`}>Name</label>
              <input id={`cab_name_${i}`} name={`cab_name_${i}`} defaultValue={p?.name} maxLength={200} />
              <label htmlFor={`cab_title_${i}`}>Position</label>
              <input id={`cab_title_${i}`} name={`cab_title_${i}`} defaultValue={p?.title} maxLength={200} />
              <label htmlFor={`cab_org_${i}`}>Company (optional)</label>
              <input id={`cab_org_${i}`} name={`cab_org_${i}`} defaultValue={p?.org} maxLength={200} />
              <label htmlFor={`cab_address_${i}`}>Address (optional)</label>
              <input id={`cab_address_${i}`} name={`cab_address_${i}`} defaultValue={p?.address} maxLength={300} />
              <label htmlFor={`cab_web_${i}`}>Website (optional, not shown on the website)</label>
              <input id={`cab_web_${i}`} name={`cab_web_${i}`} defaultValue={p?.web} maxLength={200} />
              <label htmlFor={`cab_image_${i}_file`}>Photo (JPG, PNG or WebP, up to 5 MB){p ? " – leave empty to keep the current one" : ""}</label>
              {p && <img className="adm-preview" src={p.image} alt={`Photo of ${p.name}`} />}
              <input id={`cab_image_${i}_file`} name={`cab_image_${i}_file`} type="file" accept={accept} />
              {p && (
                <label>
                  <input type="checkbox" name={`cab_del_${i}`} /> Remove this person
                </label>
              )}
            </fieldset>
          );
        })}

        <h2>Former chairmen (sorted newest first when saved)</h2>
        {Array.from({ length: chRows }, (_, i) => {
          const c = formerChairmen[i];
          return (
            <fieldset key={i} className="adm-card">
              <legend>{c ? `${c.name} ${c.from}–${c.to}` : "Add a former chairman"}</legend>
              <input type="hidden" name={`ch_keep_${i}`} value={c?.photo ?? ""} />
              <label htmlFor={`ch_name_${i}`}>Name</label>
              <input id={`ch_name_${i}`} name={`ch_name_${i}`} defaultValue={c?.name} maxLength={200} />
              <label htmlFor={`ch_from_${i}`}>From (year)</label>
              <input id={`ch_from_${i}`} name={`ch_from_${i}`} type="number" min={1900} max={2100} defaultValue={c?.from} />
              <label htmlFor={`ch_to_${i}`}>To (year)</label>
              <input id={`ch_to_${i}`} name={`ch_to_${i}`} type="number" min={1900} max={2100} defaultValue={c?.to} />
              <label htmlFor={`ch_photo_${i}_file`}>Photo{c ? " – leave empty to keep the current one" : ""}</label>
              {c && <img className="adm-preview" src={c.photo} alt={`Photo of ${c.name}`} />}
              <input id={`ch_photo_${i}_file`} name={`ch_photo_${i}_file`} type="file" accept={accept} />
              {c && (
                <label>
                  <input type="checkbox" name={`ch_del_${i}`} /> Remove this chairman
                </label>
              )}
            </fieldset>
          );
        })}
      </ActionForm>

      {versions.length > 0 && (
        <section className="adm-card">
          <h2>Earlier versions</h2>
          <p className="adm-muted">Put back an earlier saved version. The current one is kept as a version too.</p>
          {versions.map((v) => (
            <form key={v.id} action={restoreLeadership}>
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
