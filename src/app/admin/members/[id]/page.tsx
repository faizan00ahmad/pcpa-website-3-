/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/server/auth";
import { getMemberRecord, type MemberRecord } from "@/lib/server/content";
import { memberFrom, type MemberDraft } from "@/lib/memberfrom";
import { memberStatuses } from "@/lib/members";
import { getSubmission } from "@/lib/server/submissions";
import { ActionForm } from "../../ActionForm";
import { AdminShell } from "../../AdminShell";
import { DeleteBox } from "../../DeleteBox";
import { deleteMember, givePortalAccess, removePortalAccess, saveMember } from "../actions";

export const metadata: Metadata = { title: "Edit member" };

export default async function EditMember({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ from?: string }> }) {
  await requireAdmin("office");
  const { id } = await params;
  const m = id === "new" ? null : await getMemberRecord(Number(id));
  if (!m && id !== "new") notFound();
  const { from } = await searchParams;
  const source = from ? await getSubmission(from) : null;
  // what the request says, over what is already recorded
  const v: MemberDraft & Partial<MemberRecord> = { ...m, ...(source ? memberFrom(source.data) : {}) };
  if (m) v.no = m.no;

  return (
    <AdminShell current="/admin/members">
      <p>
        <Link className="adm-link" href="/admin/members">
          ← All members
        </Link>
      </p>
      <h1>{m ? "Edit member" : "Add member"}</h1>
      {source && (
        <p className="adm-card adm-narrow">
          Filled in from {source.kind.toLowerCase()}{" "}
          <Link className="adm-link" href={`/admin/submissions/${source.ref}`}>
            {source.ref}
          </Link>
          . Check every box, then save. Nothing is changed until you save.
        </p>
      )}
      <div className="adm-card adm-narrow">
        <ActionForm action={saveMember} submit="Save">
          <input type="hidden" name="from" value={source?.ref ?? ""} />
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
          <input id="company" name="company" defaultValue={v.company} required maxLength={200} />
          <label htmlFor="cls">Class *</label>
          <select id="cls" name="cls" defaultValue={v.cls ?? "Associate"}>
            <option>Corporate</option>
            <option>Associate</option>
          </select>
          <label htmlFor="no">PCPA Membership Number *</label>
          <input id="no" name="no" defaultValue={v.no} placeholder="PCPA-A-1343 (class letter and MS #)" required maxLength={30} />
          <label htmlFor="city">City</label>
          <input id="city" name="city" defaultValue={v.city} maxLength={200} />
          <label htmlFor="person">Authorized person</label>
          <input id="person" name="person" defaultValue={v.person} maxLength={200} />
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" defaultValue={v.email} maxLength={200} />
          <p className="adm-muted">Everything entered above, including the email, is shown in the public member directory.</p>
          <label htmlFor="status">Membership status (only Active members appear in the directory)</label>
          <select id="status" name="status" defaultValue={m?.status ?? "Active"}>
            {memberStatuses.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
          <label htmlFor="joined">Joining date</label>
          <input id="joined" name="joined" type="date" defaultValue={m?.joined} />
          <label htmlFor="fee_year">Fee paid for (for example 2026-27)</label>
          <input id="fee_year" name="fee_year" defaultValue={m?.feeYear} maxLength={7} />
          <label htmlFor="paid_on">Payment date</label>
          <input id="paid_on" name="paid_on" type="date" defaultValue={m?.paidOn} />
          <p className="adm-muted">Status, dates and fee are never shown in the public directory.</p>
        </ActionForm>
        {m && <DeleteBox action={deleteMember} id={String(m.id)} what="member" />}
      </div>
      {m && (
        <div className="adm-card adm-narrow">
          <h2>Member Portal</h2>
          <p className="adm-muted">{m.portal ? "This member can sign in at /portal with the membership number and their password." : "This member cannot sign in yet."} Pass the password to the authorized person yourself.</p>
          <ActionForm action={givePortalAccess} submit={m.portal ? "Give a new password" : "Give portal access"}>
            <input type="hidden" name="id" value={m.id} />
          </ActionForm>
          {m.portal && (
            <ActionForm action={removePortalAccess} submit="Remove portal access">
              <input type="hidden" name="id" value={m.id} />
            </ActionForm>
          )}
        </div>
      )}
    </AdminShell>
  );
}
