"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Notice } from "@/components/blocks";
import { Directory } from "./Directory";
import { directorySignIn } from "./directoryActions";

/**
 * The pop-up that asks for the admin email and password, and the Member Directory it opens.
 * The members are held only while this page is on screen. `children` is shown with them.
 */
export function DirectoryLogin({ children }: { children?: ReactNode }) {
  const [state, action, busy] = useActionState(directorySignIn, { error: "", email: "" });
  // drawn directly in <body>, so the page layout around it cannot shrink or clip it
  const [show, setShow] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // a page brought back whole by the Back button would still be open, so it is loaded afresh
  useEffect(() => {
    const again = (e: PageTransitionEvent) => {
      if (e.persisted) window.location.reload();
    };
    window.addEventListener("pageshow", again);
    return () => window.removeEventListener("pageshow", again);
  }, []);
  if (state.entries)
    return (
      <>
        {state.entries.length === 0 ? (
          <Notice tone="alert">The searchable directory is being compiled from the official Corporate and Associate member lists. Meanwhile, open the PDFs below.</Notice>
        ) : (
          <>
            <Notice>Corporate and Associate members (2025-26 lists) are searchable below. Membership numbers are the MS numbers from those lists.</Notice>
            <Directory entries={state.entries} />
          </>
        )}
        {children}
      </>
    );
  if (!mounted) return null;
  return createPortal(
    <div className="pc-modal" role="dialog" aria-modal="true" aria-labelledby="dl-title">
      <form action={action} className="pc-card pc-form pc-modal-box">
        <h2 className="pc-h3" id="dl-title">
          Member Directory
        </h2>
        <p>Please enter the admin email and password to open the directory.</p>
        <div className="pc-field">
          <label htmlFor="dl-email">Email</label>
          <input id="dl-email" name="email" type="email" className="pc-input" defaultValue={state.email} autoComplete="username" maxLength={100} required autoFocus />
        </div>
        <div className="pc-field">
          <label htmlFor="dl-password">Password</label>
          <div className="pc-pass">
            <input id="dl-password" name="password" type={show ? "text" : "password"} className="pc-input" autoComplete="current-password" maxLength={100} required />
            <button type="button" className="pc-pass-eye" aria-label={show ? "Hide password" : "Show password"} aria-pressed={show} onClick={() => setShow((v) => !v)}>
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                <circle cx="12" cy="12" r="3" />
                {show && <path d="M3 3l18 18" />}
              </svg>
            </button>
          </div>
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
