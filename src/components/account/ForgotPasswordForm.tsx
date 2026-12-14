"use client";

import Link from "next/link";
import { useState } from "react";
import { RESET_TTL_MINUTES } from "@/lib/password-reset-ttl";

/**
 * Ask for a password-reset link. The reply is the same for every address, so
 * this page never says whether an account exists.
 */
export default function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fieldMsg = data.error && typeof data.error === "object" ? data.error.fieldErrors?.email?.[0] : undefined;
        setError(fieldMsg ?? (typeof data.error === "string" ? data.error : "Could not send the email. Try again."));
        setBusy(false);
        return;
      }
      setSentTo(email.trim());
    } catch {
      setError("Network error. Please try again.");
    }
    setBusy(false);
  }

  if (sentTo) {
    return (
      <div className="auth__card">
        <h1 className="auth__title">Check your email</h1>
        <p className="auth__sub" role="status">
          If there is an account for <strong>{sentTo}</strong>, we have sent a link to choose a new password. It works for {RESET_TTL_MINUTES} minutes and
          only once.
        </p>
        <p className="portal-form__hint">Nothing arrived? Check your spam folder, or try again in a few minutes.</p>
        <p className="auth__alt">
          <Link href="/login">Back to log in</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="auth__card">
      <h1 className="auth__title">Forgot your password?</h1>
      <p className="auth__sub">Enter the email you signed up with and we will send you a link to choose a new one.</p>

      <form className="portal-form" onSubmit={submit}>
        {error ? (
          <p className="portal-form__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="email">
            Email
          </label>
          <input
            className="portal-form__input"
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={191}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div className="portal-form__actions">
          <button className="btn btn--primary auth__submit" type="submit" disabled={busy}>
            {busy ? "Sending…" : "Send reset link"}
          </button>
        </div>
      </form>

      <p className="auth__alt">
        Remembered it? <Link href="/login">Log in</Link>
      </p>
    </div>
  );
}
