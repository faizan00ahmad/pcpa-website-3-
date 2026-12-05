/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { blockVersions } from "@/lib/server/blocks";
import { getSettings, SETTINGS_KEY } from "@/lib/server/settings";
import { officeKeys, socialNames } from "@/lib/settings";
import { ActionForm } from "../ActionForm";
import { AdminShell, when } from "../AdminShell";
import { restoreSettings, saveSettings } from "./actions";

export const metadata: Metadata = { title: "Settings" };

function Field({ name, label, value, type = "text", max = 200 }: { name: string; label: string; value?: string | number; type?: string; max?: number }) {
  return (
    <>
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} type={type} defaultValue={value} maxLength={max} />
    </>
  );
}

export default async function SettingsAdmin() {
  await requireAdmin("owner");
  const s = await getSettings();
  const versions = await blockVersions(SETTINGS_KEY);
  const mailRows = s.mailboxes.length + 2;

  return (
    <AdminShell current="/admin/settings">
      <h1>Settings</h1>
      <p className="adm-muted">Phone numbers, email addresses, offices and social links shown on the home page, Contact page, Secretariat page and footer. Who receives the website forms is set on the server and is not changed here.</p>
      <ActionForm action={saveSettings} submit="Save settings">
        <fieldset className="adm-card">
          <legend>Main contact details</legend>
          <Field name="email" label="General email" value={s.email} type="email" />
          <Field name="phone" label="Main phone" value={s.phone} max={30} />
          <Field name="mobile" label="Main mobile" value={s.mobile} max={30} />
          <Field name="tagline" label="Footer line under the name" value={s.tagline} />
          <Field name="copyright" label="Copyright line" value={s.copyright} />
        </fieldset>

        {officeKeys.map((key) => {
          const o = s.offices[key];
          const rows = o.contacts.length + 2;
          return (
            <fieldset key={key} className="adm-card">
              <legend>{o.name}</legend>
              <Field name={`${key}_name`} label="Office name" value={o.name} />
              <Field name={`${key}_area`} label="Short location" value={o.area} max={100} />
              <Field name={`${key}_address`} label="Full address" value={o.address} max={300} />
              <Field name={`${key}_phone`} label="Office phone" value={o.phone} max={30} />
              <Field name={`${key}_mobile`} label="Office mobile (optional)" value={o.mobile} max={30} />
              <Field name={`${key}_email`} label="Office email" value={o.email} type="email" />
              <Field name={`${key}_lat`} label="Map latitude (in Google Maps, right-click the entrance and copy the two numbers)" value={o.geo.lat} max={20} />
              <Field name={`${key}_lon`} label="Map longitude" value={o.geo.lon} max={20} />

              <input type="hidden" name={`${key}_n`} value={rows} />
              {Array.from({ length: rows }, (_, i) => {
                const c = o.contacts[i];
                return (
                  <fieldset key={c?.name ?? `new-${i}`} className="adm-card">
                    <legend>{c ? c.name : "Add a contact person"}</legend>
                    <Field name={`${key}_c_name_${i}`} label="Name" value={c?.name} />
                    <Field name={`${key}_c_role_${i}`} label="Role" value={c?.role} />
                    <Field name={`${key}_c_phone_${i}`} label="Phone" value={c?.phone} max={30} />
                    <input type="hidden" name={`${key}_c_keep_${i}`} value={c?.photo ?? ""} />
                    {c?.photo && <img className="adm-preview" src={c.photo} alt={c.name} />}
                    <label htmlFor={`${key}_c_file_${i}`}>Photo (optional; people with a photo also appear on the home page)</label>
                    <input id={`${key}_c_file_${i}`} name={`${key}_c_file_${i}`} type="file" accept="image/jpeg,image/png,image/webp" />
                    {c?.photo && (
                      <label>
                        <input type="checkbox" name={`${key}_c_nophoto_${i}`} /> Remove the photo
                      </label>
                    )}
                    {c && (
                      <label>
                        <input type="checkbox" name={`${key}_c_del_${i}`} /> Remove this person
                      </label>
                    )}
                  </fieldset>
                );
              })}
            </fieldset>
          );
        })}

        <fieldset className="adm-card">
          <legend>Who to write to (Contact page)</legend>
          <input type="hidden" name="m_n" value={mailRows} />
          {Array.from({ length: mailRows }, (_, i) => {
            const m = s.mailboxes[i];
            return (
              <fieldset key={m?.email ?? `new-${i}`} className="adm-card">
                <legend>{m ? m.role : "Add an address"}</legend>
                <Field name={`m_role_${i}`} label="Position or office" value={m?.role} />
                <Field name={`m_name_${i}`} label="Name (optional)" value={m?.name} />
                <Field name={`m_email_${i}`} label="Email" value={m?.email} type="email" />
                {m && (
                  <label>
                    <input type="checkbox" name={`m_del_${i}`} /> Remove this address
                  </label>
                )}
              </fieldset>
            );
          })}
        </fieldset>

        <fieldset className="adm-card">
          <legend>Social media</legend>
          <p className="adm-muted">Leave a box empty to hide that icon.</p>
          {socialNames.map((n) => (
            <Field key={n} name={`s_${n}`} label={`${n} page address`} value={s.socials[n]} type="url" max={300} />
          ))}
        </fieldset>
      </ActionForm>

      {versions.length > 0 && (
        <section className="adm-card">
          <h2>Earlier versions</h2>
          <p className="adm-muted">Put back an earlier saved version. The current one is kept as a version too.</p>
          {versions.map((v) => (
            <form key={v.id} action={restoreSettings}>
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
