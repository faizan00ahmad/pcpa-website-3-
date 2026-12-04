"use client";

import Link from "next/link";

export default function AdminError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="adm adm-center">
      <div className="adm-card adm-login">
        <h1>Something went wrong</h1>
        <p className="adm-muted">The page or the last action failed. Nothing further was changed. Try again; if it repeats, check System and the server log.</p>
        <button type="button" className="adm-btn" onClick={reset}>
          Try again
        </button>
        <Link className="adm-link" href="/admin">
          Dashboard
        </Link>
      </div>
    </div>
  );
}
