"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";

/** Change your own password. POSTs /api/account/password, which checks the current one. */
export default function PasswordForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setBusy(true);
    setError(null);
    setSaved(false);
    setFieldErrors({});
    const form = new FormData(formEl);
    const next = String(form.get("newPassword") ?? "");
    if (next !== String(form.get("confirm") ?? "")) {
      setFieldErrors({ confirm: ["The two new passwords do not match."] });
      setBusy(false);
      return;
    }
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: String(form.get("currentPassword") ?? ""), newPassword: next }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not change the password.");
        }
        return;
      }
      formEl.reset();
      setSaved(true);
      // The change ended every sign-in this account had, including this one. Clear the
      // cookie and go to the login page, which says the password was changed.
      await signOut({ redirect: false });
      window.location.assign("/login?reset=1");
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const err = (name: string) => (fieldErrors[name]?.[0] ? <p className="portal-form__hint is-error">{fieldErrors[name]?.[0]}</p> : null);

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="pw-current">
          Current password
        </label>
        <input className="portal-form__input" id="pw-current" name="currentPassword" type="password" autoComplete="current-password" required />
        {err("currentPassword")}
      </div>
      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="pw-new">
            New password
          </label>
          <input className="portal-form__input" id="pw-new" name="newPassword" type="password" autoComplete="new-password" required minLength={8} />
          <p className="portal-form__hint">At least 8 characters.</p>
          {err("newPassword")}
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="pw-confirm">
            Repeat new password
          </label>
          <input className="portal-form__input" id="pw-confirm" name="confirm" type="password" autoComplete="new-password" required />
          {err("confirm")}
        </div>
      </div>
      {saved ? (
        <p className="portal-form__hint" role="status">
          Your password has been changed. Taking you to sign in again…
        </p>
      ) : null}
      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Saving…" : "Change password"}
        </button>
      </div>
    </form>
  );
}
