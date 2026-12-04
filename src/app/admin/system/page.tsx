import type { Metadata } from "next";
import { requireAdmin } from "@/lib/server/auth";
import { systemChecks } from "@/lib/server/health";
import { listSubmissions } from "@/lib/server/submissions";
import { ActionForm } from "../ActionForm";
import { AdminShell } from "../AdminShell";
import { endAllSessions, retryEmails } from "./actions";

export const metadata: Metadata = { title: "System" };

export default async function SystemPage() {
  await requireAdmin();
  const [checks, waiting] = await Promise.all([systemChecks(), listSubmissions({ mail: "problem" }, 0)]);
  return (
    <AdminShell current="/admin/system">
      <h1>System</h1>
      <div className="adm-card adm-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>Check</th>
              <th>Result</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {checks.map((c) => (
              <tr key={c.name}>
                <td>{c.name}</td>
                <td>
                  <span className="adm-badge">{c.ok ? "OK" : "Attention"}</span>
                </td>
                <td>{c.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Backup</h2>
      <section className="adm-card">
        <p className="adm-muted">One ZIP with the database and every uploaded file, including visitors&apos; documents. It holds private data: keep it somewhere safe. Download one at least every week.</p>
        <p>
          <a className="adm-btn" href="/admin/system/backup" download>
            Download backup
          </a>
        </p>
      </section>

      <h2>Emails not sent: {waiting.total}</h2>
      <section className="adm-card">
        <p className="adm-muted">Submissions are always saved here. If the mail server was unavailable, send the waiting ones again (20 at a time).</p>
        <ActionForm action={retryEmails} submit="Send waiting emails">
          {null}
        </ActionForm>
      </section>

      <h2>Sessions</h2>
      <section className="adm-card">
        <p className="adm-muted">Ends every signed-in session, on every device, including this one. Use it if a device was lost or shared.</p>
        <form action={endAllSessions}>
          <button type="submit" className="adm-btn adm-btn-danger">
            Sign out everywhere
          </button>
        </form>
      </section>
    </AdminShell>
  );
}
