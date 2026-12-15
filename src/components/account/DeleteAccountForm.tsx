"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";

/** Delete your own account. POSTs /api/account/delete, which checks the password and open orders. */
export default function DeleteAccountForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFieldErrors({});
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/account/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: String(form.get("password") ?? ""), confirm: String(form.get("confirm") ?? "").trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not delete the account.");
        }
        return;
      }
      await signOut({ redirect: false });
      window.location.assign("/delete-account?done=1");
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
      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="del-password">
            Your password
          </label>
          <input className="portal-form__input" id="del-password" name="password" type="password" autoComplete="current-password" required />
          {err("password")}
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="del-confirm">
            Type DELETE to confirm
          </label>
          <input className="portal-form__input" id="del-confirm" name="confirm" type="text" autoComplete="off" required />
          {err("confirm")}
        </div>
      </div>
      <div className="portal-form__actions">
        <button type="submit" className="btn btn--danger" disabled={busy}>
          {busy ? "Deleting…" : "Delete my account"}
        </button>
      </div>
    </form>
  );
}
