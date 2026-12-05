"use client";

import { useActionState } from "react";
import { portalPassword, portalSignIn } from "./portalActions";

const empty = { error: "", message: "", number: "" };

export function PortalSignIn() {
  const [state, action, busy] = useActionState(portalSignIn, empty);
  return (
    <form action={action} className="pc-card pc-form" aria-label="Member portal sign in">
      <h2 className="pc-h3">Member Portal sign in</h2>
      <div className="pc-field">
        <label htmlFor="pm-number">PCPA membership number</label>
        <input id="pm-number" name="number" className="pc-input" defaultValue={state.number} placeholder="PCPA-A-1343" autoComplete="username" maxLength={30} required />
      </div>
      <div className="pc-field">
        <label htmlFor="pm-password">Password</label>
        <input id="pm-password" name="password" type="password" className="pc-input" autoComplete="current-password" required />
      </div>
      {state.error && (
        <p className="pc-alert" role="alert">
          {state.error}
        </p>
      )}
      <div className="pc-actions">
        <button className="pc-btn pc-btn-primary" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </div>
    </form>
  );
}

export function PortalPassword({ minLength }: { minLength: number }) {
  const [state, action, busy] = useActionState(portalPassword, empty);
  return (
    <form action={action} className="pc-card pc-form" aria-label="Change password">
      <h2 className="pc-h3">Change password</h2>
      {[
        ["current", "Current password", "current-password"],
        ["next", `New password (at least ${minLength} characters)`, "new-password"],
        ["again", "New password again", "new-password"],
      ].map(([name, label, auto]) => (
        <div key={name} className="pc-field">
          <label htmlFor={`pm-${name}`}>{label}</label>
          <input id={`pm-${name}`} name={name} type="password" className="pc-input" autoComplete={auto} required />
        </div>
      ))}
      {state.error && (
        <p className="pc-alert" role="alert">
          {state.error}
        </p>
      )}
      {state.message && <p role="status">{state.message}</p>}
      <div className="pc-actions">
        <button className="pc-btn pc-btn-outline" type="submit" disabled={busy}>
          {busy ? "Saving…" : "Change password"}
        </button>
      </div>
    </form>
  );
}
