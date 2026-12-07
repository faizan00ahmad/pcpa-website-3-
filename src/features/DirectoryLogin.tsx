"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { directorySignIn } from "./directoryActions";

/** The pop-up that asks for the HR email and password before the Member Directory opens. */
export function DirectoryLogin() {
  const [state, action, busy] = useActionState(directorySignIn, { error: "", email: "" });
  // drawn directly in <body>, so the page layout around it cannot shrink or clip it
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return null;
  return createPortal(
    <div className="pc-modal" role="dialog" aria-modal="true" aria-labelledby="dl-title">
      <form action={action} className="pc-card pc-form pc-modal-box">
        <h2 className="pc-h3" id="dl-title">
          Member Directory
        </h2>
        <p>Please enter the HR email and password to open the directory.</p>
        <div className="pc-field">
          <label htmlFor="dl-email">Email</label>
          <input id="dl-email" name="email" type="email" className="pc-input" defaultValue={state.email} autoComplete="username" maxLength={100} required autoFocus />
        </div>
        <div className="pc-field">
          <label htmlFor="dl-password">Password</label>
          <input id="dl-password" name="password" type="password" className="pc-input" autoComplete="current-password" maxLength={100} required />
        </div>
        {state.error && (
          <p className="pc-alert" role="alert">
            {state.error}
          </p>
        )}
        <div className="pc-actions">
          <button className="pc-btn pc-btn-primary" type="submit" disabled={busy}>
            {busy ? "Opening…" : "Open directory"}
          </button>
          <Link className="pc-btn pc-btn-outline" href="/membership">
            Cancel
          </Link>
        </div>
      </form>
    </div>,
    document.body,
  );
}
