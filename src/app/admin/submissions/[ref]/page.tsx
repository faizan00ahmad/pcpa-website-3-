import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { attachmentsOf } from "@/features/attachments";
import { statusesFor } from "@/features/statuses";
import { extraDetails, matchedMember } from "@/lib/extras";
import { requireAdmin } from "@/lib/server/auth";
import { formFor, getSubmission } from "@/lib/server/submissions";
import { AdminShell, when } from "../../AdminShell";
import { removeSubmission, resendEmail, saveSubmission } from "../actions";

export const metadata: Metadata = { title: "Submission" };

export default async function SubmissionPage({ params, searchParams }: { params: Promise<{ ref: string }>; searchParams: Promise<{ saved?: string }> }) {
  await requireAdmin();
  const s = await getSubmission((await params).ref);
  if (!s) notFound();
  const { saved } = await searchParams;
  const fields = formFor(s.ref.split("-")[1])?.fields ?? [];

  return (
    <AdminShell current="/admin/submissions">
      <p>
        <Link className="adm-link" href="/admin/submissions">
          ← All submissions
        </Link>
      </p>
      <h1>
        {s.kind} · {s.ref}
      </h1>
      <p className="adm-muted">
        Received {when(s.createdAt)}
        {s.updatedAt && ` · last updated ${when(s.updatedAt)}`}
      </p>

      <form action={resendEmail} className="adm-card">
        <input type="hidden" name="ref" value={s.ref} />
        <p>
          <strong>Email to HR and the Secretary General: </strong>
          {s.mailStatus === "sent" ? "sent" : s.mailStatus === "failed" ? `not sent (${s.mailError})` : s.mailStatus === "off" ? "not sent, email is not set up yet" : "not sent yet"}
        </p>
        <button type="submit" className="adm-btn">
          {s.mailStatus === "sent" ? "Send again" : "Send now"}
        </button>
      </form>

      <div className="adm-two">
        <section className="adm-card">
          <h2>Details</h2>
          <dl className="adm-dl">
            {s.data.contact && !fields.some((f) => f.name === "contact") && (
              <div>
                <dt>Email / Mobile</dt>
                <dd>{s.data.contact}</dd>
              </div>
            )}
            {fields
              .filter((f) => f.type !== "file")
              .map((f) => (
                <div key={f.name}>
                  <dt>{f.label}</dt>
                  <dd>{s.data[f.name] || "—"}</dd>
                </div>
              ))}
            {matchedMember(s.data).map(([label, value]) => (
              <div key={label}>
                <dt>{label} (from the member list)</dt>
                <dd>{value}</dd>
              </div>
            ))}
            {extraDetails(s.data, fields).map(([label, value]) => (
              <div key={label}>
                <dt>{label} (no longer on the form)</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {attachmentsOf(s.data).length > 0 && (
            <>
              <h2>Attached documents</h2>
              <ul>
                {attachmentsOf(s.data).map((a) => (
                  <li key={a.file}>
                    <a className="adm-link" href={`/admin/submissions/${s.ref}/file/${a.file}`} download>
                      {a.name}
                    </a>{" "}
                    <span className="adm-muted">({Math.max(1, Math.round(a.size / 1024))} KB)</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="adm-card">
          <h2>Action</h2>
          <form action={saveSubmission} className="adm-form" key={s.updatedAt ?? "new"}>
            <input type="hidden" name="ref" value={s.ref} />
            <label htmlFor="status">Status</label>
            <select id="status" name="status" defaultValue={s.status}>
              {statusesFor(s.kind).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <label htmlFor="reply">Message to the sender (complaints: shown on Track Complaint)</label>
            <textarea id="reply" name="reply" rows={3} maxLength={1000} defaultValue={s.reply} />
            <label htmlFor="notes">Private notes (only visible here)</label>
            <textarea id="notes" name="notes" rows={3} maxLength={3000} defaultValue={s.notes} />
            <button type="submit" className="adm-btn">
              Save
            </button>
            {saved && (
              <p className="adm-muted" role="status">
                Saved.
              </p>
            )}
          </form>
          <details className="adm-delete">
            <summary>Delete this submission</summary>
            <p className="adm-error">This cannot be undone.</p>
            <form action={removeSubmission}>
              <input type="hidden" name="ref" value={s.ref} />
              <button type="submit" className="adm-btn adm-btn-danger">
                Yes, delete
              </button>
            </form>
          </details>
        </section>
      </div>
    </AdminShell>
  );
}
