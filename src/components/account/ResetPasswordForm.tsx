"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/** Choose a new password from an emailed link (?token=). */
function Form() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [linkBad, setLinkBad] = useState(token.length === 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setFieldError("");
    if (password !== confirm) {
      setFieldError("The two passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/account/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors?.password) {
          setFieldError(data.error.fieldErrors.password[0]);
        } else if (res.status === 400) {
          setLinkBad(true);
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not change the password. Try again.");
        }
        setBusy(false);
        return;
      }
      router.push("/login?reset=1");
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  if (linkBad) {
    return (
      <div className="auth__card">
        <h1 className="auth__title">This link does not work</h1>
        <p className="auth__sub" role="alert">
          The link is invalid, has already been used, or has expired. Reset links work once and only for a short time.
        </p>
        <div className="portal-form__actions">
          <Link className="btn btn--primary auth__submit" href="/forgot-password">
            Request a new link
          </Link>
        </div>
        <p className="auth__alt">
          <Link href="/login">Back to log in</Link>
        </p>
      </div>
    );
  }

  return (
    <div className="auth__card">
      <h1 className="auth__title">Choose a new password</h1>
      <p className="auth__sub">Pick a password you have not used elsewhere.</p>

      <form className="portal-form" onSubmit={submit}>
        {error ? (
          <p className="portal-form__error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="password">
            New password
          </label>
          <input
            className="portal-form__input"
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <p className="portal-form__hint">At least 8 characters.</p>
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="confirm">
            Repeat the new password
          </label>
          <input
            className="portal-form__input"
            id="confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            required
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          {fieldError ? <p className="portal-form__hint is-error">{fieldError}</p> : null}
        </div>
        <div className="portal-form__actions">
          <button className="btn btn--primary auth__submit" type="submit" disabled={busy}>
            {busy ? "Saving…" : "Change password"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function ResetPasswordForm() {
  return (
    <Suspense fallback={<div className="auth__card" />}>
      <Form />
    </Suspense>
  );
}
