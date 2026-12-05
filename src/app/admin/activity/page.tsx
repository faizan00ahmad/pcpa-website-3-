import type { Metadata } from "next";
import { recentAudit } from "@/lib/server/audit";
import { requireAdmin } from "@/lib/server/auth";
import { AdminShell, when } from "../AdminShell";

export const metadata: Metadata = { title: "Activity" };

export default async function ActivityPage() {
  await requireAdmin("owner");
  const lines = await recentAudit(200);
  return (
    <AdminShell current="/admin/activity">
      <h1>Activity</h1>
      <p className="adm-muted">What was changed in the admin panel, newest first (the last 200 entries).</p>
      <div className="adm-card adm-scroll">
        <table className="adm-table">
          <thead>
            <tr>
              <th>When</th>
              <th>Who</th>
              <th>What</th>
              <th>Item</th>
              <th>Details</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l) => (
              <tr key={l.id}>
                <td>{when(l.at)}</td>
                <td>{l.who || "—"}</td>
                <td>{l.action}</td>
                <td>{l.target || "—"}</td>
                <td>{l.summary || "—"}</td>
              </tr>
            ))}
            {!lines.length && (
              <tr>
                <td colSpan={5} className="adm-muted">
                  Nothing recorded yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
