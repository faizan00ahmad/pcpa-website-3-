"use client";

import { useState } from "react";

/** Sends the chosen ZIP straight to the server: backups can be larger than an ordinary form allows. */
export function RestoreForm() {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ error?: string; message?: string }>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const file = form.get("backup");
    if (!(file instanceof File) || !file.size) return setResult({ error: "Choose the backup file first." });
    if (String(form.get("confirm")).trim() !== "RESTORE") return setResult({ error: "Type RESTORE in the box to confirm." });
    setBusy(true);
    setResult({});
    try {
      const response = await fetch("/api/admin/restore", { method: "POST", headers: { "x-pcpa-restore": "yes", "content-type": "application/zip" }, body: file });
      setResult(await response.json());
    } catch {
      setResult({ error: "The upload did not finish. Check the connection and the server's upload size limit." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="adm-form" onSubmit={submit}>
      <label htmlFor="backup">Backup ZIP downloaded from this screen</label>
      <input id="backup" name="backup" type="file" accept=".zip" />
      <label htmlFor="confirm">Type RESTORE to confirm</label>
      <input id="confirm" name="confirm" autoComplete="off" />
      {result.error && (
        <p className="adm-error" role="alert">
          {result.error}
        </p>
      )}
      {result.message && (
        <p className="adm-muted" role="status">
          {result.message}
        </p>
      )}
      <button type="submit" className="adm-btn adm-btn-danger" disabled={busy}>
        {busy ? "Restoring… do not close this page" : "Restore this backup"}
      </button>
    </form>
  );
}
