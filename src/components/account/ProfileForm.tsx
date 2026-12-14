"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Change your own name and mobile number. PATCHes /api/account/profile. */
export default function ProfileForm({ name, phone, email }: { name: string; phone: string; email: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setSaved(false);
    setFieldErrors({});
    const form = new FormData(e.currentTarget);
    const phoneValue = String(form.get("phone") ?? "").trim();
    try {
      const res = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: String(form.get("name") ?? ""), ...(phoneValue ? { phone: phoneValue } : {}) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not save.");
        }
        return;
      }
      setSaved(true);
      router.refresh();
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="portal-form" onSubmit={submit} noValidate>
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="profile-email">
          Email
        </label>
        <input className="portal-form__input" id="profile-email" value={email} readOnly />
        <p className="portal-form__hint">Your email is your login and cannot be changed here.</p>
      </div>
      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="profile-name">
            Full name
          </label>
          <input className="portal-form__input" id="profile-name" name="name" defaultValue={name} required maxLength={80} />
          {fieldErrors.name?.[0] ? <p className="portal-form__hint is-error">{fieldErrors.name[0]}</p> : null}
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="profile-phone">
            Mobile number
          </label>
          <input className="portal-form__input" id="profile-phone" name="phone" type="tel" defaultValue={phone} placeholder="01712345678" />
          {fieldErrors.phone?.[0] ? <p className="portal-form__hint is-error">{fieldErrors.phone[0]}</p> : null}
        </div>
      </div>
      {saved ? (
        <p className="portal-form__hint" role="status">
          Saved.
        </p>
      ) : null}
      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}
