"use client";

import { signIn } from "next-auth/react";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { safeCallbackPath } from "@/lib/safe-callback";

/**
 * Customer sign-up. Creates the account through /api/account/register, then
 * signs in straight away and returns to where the shopper was going (?callbackUrl=,
 * for example checkout). Stores apply on /vendor/apply instead.
 */

type FieldErrors = Record<string, string[] | undefined>;

function RegisterForm() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl");
  const safeCallback = safeCallbackPath(callbackUrl);
  const loginHref = callbackUrl ? `/login?callbackUrl=${encodeURIComponent(safeCallback)}` : "/login";

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setFieldErrors({});

    const form = new FormData(e.currentTarget);
    const text = (key: string) => String(form.get(key) ?? "");
    const phone = text("phone").trim();
    const email = text("email").trim();
    const password = text("password");

    try {
      const res = await fetch("/api/account/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: text("name"), email, ...(phone ? { phone } : {}), password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.error && typeof data.error === "object" && data.error.fieldErrors) {
          setFieldErrors(data.error.fieldErrors as FieldErrors);
          setError("Please fix the highlighted fields.");
        } else {
          setError(typeof data.error === "string" ? data.error : "Could not create your account.");
        }
        setBusy(false);
        return;
      }
      const signedIn = await signIn("credentials", { email, password, redirect: false });
      if (signedIn?.error) {
        // The account exists; only the automatic sign-in failed.
        router.push(loginHref);
        return;
      }
      router.push(safeCallback);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
      setBusy(false);
    }
  }

  const err = (name: string) =>
    fieldErrors[name]?.[0] ? <p className="portal-form__hint is-error">{fieldErrors[name]?.[0]}</p> : null;

  return (
    <div className="auth__card">
      <h1 className="auth__title">Create an account</h1>
      <p className="auth__sub">Sign up to order, track deliveries and review what you buy.</p>

      <form className="portal-form" onSubmit={submit} noValidate>
        {error ? (
          <p className="portal-form__error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="name">
            Full name
          </label>
          <input className="portal-form__input" id="name" name="name" autoComplete="name" required maxLength={80} />
          {err("name")}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="email">
            Email
          </label>
          <input className="portal-form__input" id="email" name="email" type="email" autoComplete="email" required maxLength={191} />
          {err("email")}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="phone">
            Mobile number (optional)
          </label>
          <input className="portal-form__input" id="phone" name="phone" type="tel" autoComplete="tel" placeholder="01712345678" />
          {err("phone")}
        </div>

        <div className="portal-form__field">
          <label className="portal-form__label" htmlFor="password">
            Password
          </label>
          <input className="portal-form__input" id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
          <p className="portal-form__hint">At least 8 characters.</p>
          {err("password")}
        </div>

        <div className="portal-form__actions">
          <button className="btn btn--primary auth__submit" type="submit" disabled={busy}>
            {busy ? "Creating account…" : "Create account"}
          </button>
        </div>
        <p className="portal-form__hint">
          By creating an account you agree to our <Link href="/terms">terms</Link> and accept our <Link href="/privacy">privacy policy</Link>.
        </p>
      </form>

      <p className="auth__alt">
        Already have an account? <Link href={loginHref}>Log in</Link>
      </p>
      <p className="auth__alt">
        Want to sell here? <Link href="/vendor/apply">Apply for a store</Link>
      </p>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <main className="container auth">
      <Suspense fallback={<div className="auth__card" />}>
        <RegisterForm />
      </Suspense>
    </main>
  );
}
