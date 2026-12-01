"use client";

import { useState, useTransition } from "react";

export type ActionResult = { error?: string; message?: string } | void;

/** A form that keeps what was typed when the server reports a problem. */
export function ActionForm({ action, submit, children, className = "adm-form" }: { action: (form: FormData) => Promise<ActionResult>; submit: string; children: React.ReactNode; className?: string }) {
  const [result, setResult] = useState<{ error?: string; message?: string }>({});
  const [busy, start] = useTransition();
  return (
    <form
      className={className}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setResult({});
        start(async () => {
          try {
            setResult((await action(data)) ?? {});
          } catch (error) {
            // a redirect after saving is not a failure
            if (error instanceof Error && error.message.includes("NEXT_REDIRECT")) throw error;
            setResult({ error: "Could not save. Check the file size (pictures 5 MB, documents 20 MB) and try again." });
          }
        });
      }}
    >
      {children}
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
      <button type="submit" className="adm-btn" disabled={busy}>
        {busy ? "Saving…" : submit}
      </button>
    </form>
  );
}
