"use client";

import { useActionState } from "react";
import { loginAction } from "../actions";

export function LoginForm() {
  const [state, action, busy] = useActionState(loginAction, { error: "", email: "" });
  return (
    <form action={action} className="adm-card adm-login">
      <h1>PCPA Admin</h1>
      <p className="adm-muted">Sign in to manage the website.</p>
      <label htmlFor="adm-email">Email</label>
      <input id="adm-email" name="email" type="email" autoComplete="username" defaultValue={state.email} required />
      <label htmlFor="adm-password">Password</label>
      <input id="adm-password" name="password" type="password" autoComplete="current-password" required />
      {state.error && (
        <p className="adm-error" role="alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="adm-btn" disabled={busy}>
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
