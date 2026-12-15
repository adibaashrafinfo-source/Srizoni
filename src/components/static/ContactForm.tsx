"use client";

import { useState } from "react";

/** Public Contact form. POSTs /api/contact. The "website" field is hidden from people; only bots fill it. */
export default function ContactForm() {
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[] | undefined>>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setBusy(true);
    setError(null);
    setFieldErrors({});
    const form = new FormData(formEl);
    const text = (k: string) => String(form.get(k) ?? "");
    const phone = text("phone").trim();
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: text("name"), email: text("email"), ...(phone ? { phone } : {}), message: text("message"), website: text("website") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not send your message.");
        }
        return;
      }
      formEl.reset();
      setSent(true);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const err = (name: string) => (fieldErrors[name]?.[0] ? <p className="portal-form__hint is-error">{fieldErrors[name]?.[0]}</p> : null);

  if (sent) {
    return (
      <div className="contact-form contact-form--sent" role="status">
        <h2>Message sent</h2>
        <p>Thank you. We have your message and will reply by email.</p>
        <button type="button" className="btn btn--outline" onClick={() => setSent(false)}>
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form className="portal-form contact-form" onSubmit={submit} noValidate aria-labelledby="contact-form-title">
      <h2 id="contact-form-title">Send us a message</h2>
      {error ? (
        <p className="portal-form__error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="portal-form__row">
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="cf-name">
            Your name
          </label>
          <input className="portal-form__input" id="cf-name" name="name" type="text" autoComplete="name" required maxLength={80} />
          {err("name")}
        </div>
        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="cf-email">
            Email
          </label>
          <input className="portal-form__input" id="cf-email" name="email" type="email" autoComplete="email" required maxLength={191} />
          {err("email")}
        </div>
      </div>
      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="cf-phone">
          Mobile number (optional)
        </label>
        <input className="portal-form__input" id="cf-phone" name="phone" type="tel" autoComplete="tel" maxLength={30} />
        {err("phone")}
      </div>
      <div className="portal-form__field">
        <label className="portal-form__label" htmlFor="cf-message">
          Message
        </label>
        <textarea className="portal-form__input" id="cf-message" name="message" rows={6} required maxLength={2000} />
        <p className="portal-form__hint">Include your order number if it is about an order.</p>
        {err("message")}
      </div>
      {/* Spam trap: hidden from people and from screen readers. */}
      <div className="contact-form__trap" aria-hidden="true">
        <label htmlFor="cf-website">Leave this empty</label>
        <input id="cf-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="portal-form__actions">
        <button type="submit" className="btn btn--primary" disabled={busy}>
          {busy ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  );
}
