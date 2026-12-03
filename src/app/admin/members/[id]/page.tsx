/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getMembers } from "@/lib/server/content";
import { ActionForm } from "../../ActionForm";
import { AdminShell } from "../../AdminShell";
import { DeleteBox } from "../../DeleteBox";
import { deleteMember, saveMember } from "../actions";

export const metadata: Metadata = { title: "Edit member" };

export default async function EditMember({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const m = (await getMembers()).find((x) => String(x.id) === id);
  if (!m && id !== "new") notFound();

  return (
    <AdminShell current="/admin/members">
      <p>
        <Link className="adm-link" href="/admin/members">
          ← All members
        </Link>
      </p>
      <h1>{m ? "Edit member" : "Add member"}</h1>
      <div className="adm-card adm-narrow">
        <ActionForm action={saveMember} submit="Save">
          <input type="hidden" name="id" value={m?.id ?? ""} />
          <label htmlFor="photo">Photo or logo (JPG, PNG or WebP, up to 5 MB)</label>
          {m?.photo && (
            <>
              <img className="adm-preview" src={m.photo} alt="Current photo" />
              <label className="adm-check">
                <input type="checkbox" name="removePhoto" /> Remove this photo
              </label>
            </>
          )}
          <input id="photo" name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
          <label htmlFor="company">Company name *</label>
          <input id="company" name="company" defaultValue={m?.company} required maxLength={200} />
          <label htmlFor="cls">Class *</label>
          <select id="cls" name="cls" defaultValue={m?.cls ?? "Associate"}>
            <option>Corporate</option>
            <option>Associate</option>
          </select>
          <label htmlFor="no">PCPA Membership Number *</label>
          <input id="no" name="no" defaultValue={m?.no} placeholder="PCPA-A-1343 (class letter and MS #)" required maxLength={30} />
          <label htmlFor="city">City</label>
          <input id="city" name="city" defaultValue={m?.city} maxLength={200} />
          <label htmlFor="person">Authorized person</label>
          <input id="person" name="person" defaultValue={m?.person} maxLength={200} />
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" defaultValue={m?.email} maxLength={200} />
          <p className="adm-muted">Everything entered here, including the email, is shown in the public member directory.</p>
        </ActionForm>
        {m && <DeleteBox action={deleteMember} id={String(m.id)} what="member" />}
      </div>
    </AdminShell>
  );
}
