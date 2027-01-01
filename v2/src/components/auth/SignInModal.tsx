"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { X } from "lucide-react";
import { useT } from "@/components/layout/useT";
import { rich } from "@/lib/rich";
import { useUi } from "@/store/uiStore";
import { useToast } from "@/store/toastStore";
import { roleHome } from "@/lib/role-home";
import { DEMO_LOGINS, DEMO_PASSWORD, matchDemoLogin } from "@/lib/demo/logins";

function continueUrl(): string {
  const here = typeof window === "undefined" ? "/" : window.location.pathname + window.location.search;
  return `/signin-continue?next=${encodeURIComponent(here)}`;
}

export default function SignInModal({ social, preview = false }: { social: { google: boolean; facebook: boolean }; preview?: boolean }) {
  const t = useT();
  const { signInOpen, closeSignIn } = useUi();
  const show = useToast((s) => s.show);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const firstField = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!signInOpen) return;
    firstField.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeSignIn();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [signInOpen, closeSignIn]);

  if (!signInOpen) return null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (preview) {
      // No accounts exist in the preview: a demo login just opens its dashboard (a shopper in the middle of buying stays there).
      const demo = matchDemoLogin(identifier, password);
      if (!demo) { setError(t("This is a design preview: use one of the demo logins above.")); return; }
      setBusy(true);
      const here = window.location.pathname;
      const next = demo.role === "customer" && (here === "/cart" || here === "/checkout") ? here : demo.home;
      window.location.assign(`/preview/as?role=${demo.role}&next=${encodeURIComponent(next)}`);
      return;
    }
    setBusy(true);
    const res = await signIn("credentials", { identifier, password, redirect: false });
    setBusy(false);
    if (res?.error) {
      setError(t("Email/phone or password is incorrect"));
      return;
    }
    setPassword("");
    // One sign-in for all: admin, seller and hub staff go to their own dashboard, a shopper stays put.
    const session = (await fetch("/api/auth/session").then((r) => r.json()).catch(() => null)) as { user?: { role?: string } } | null;
    const role = session?.user?.role;
    if (role === "admin" || role === "seller" || role === "hub_staff") { window.location.assign(roleHome(role)); return; }
    closeSignIn();
    show(t("Signed in. Welcome back!"));
  }

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && closeSignIn()}>
      <div role="dialog" aria-modal="true" aria-labelledby="signin-title" className="relative max-h-[calc(100dvh-2rem)] w-full max-w-[420px] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl sm:p-8">
        <button onClick={closeSignIn} aria-label="Close" className="absolute right-4 top-4 rounded-full p-1 text-srizoni-faint hover:bg-srizoni-bg hover:text-srizoni-ink">
          <X size={20} />
        </button>
        <div className="mb-5 flex flex-col items-center text-center">
          <Image src="/images/logo-480.webp" alt="Srizoni" width={120} height={44} className="mb-3 h-11 w-auto" priority />
          <h2 id="signin-title" className="text-[22px] font-extrabold text-srizoni-navy">{t("Welcome to Srizoni")}</h2>
          <p className="mt-1 text-[13px] text-srizoni-muted">{t("Sign in to track orders and check out faster")}</p>
        </div>

        {social.google || social.facebook ? (
          <>
            <div className="space-y-2.5">
              {social.google ? (
                <button onClick={() => signIn("google", { callbackUrl: continueUrl() })} className="flex w-full items-center justify-center gap-2 rounded-full border border-[#ddd] bg-white py-2.5 text-sm font-semibold text-srizoni-ink hover:bg-srizoni-bg">
                  {t("Continue with Google")}
                </button>
              ) : null}
              {social.facebook ? (
                <button onClick={() => signIn("facebook", { callbackUrl: continueUrl() })} className="flex w-full items-center justify-center gap-2 rounded-full bg-[#1877F2] py-2.5 text-sm font-semibold text-white hover:opacity-90">
                  {t("Continue with Facebook")}
                </button>
              ) : null}
            </div>
            <div className="my-4 flex items-center gap-3 text-xs text-srizoni-faint">
              <span className="h-px flex-1 bg-[#e5e5e5]" />
              {t("or sign in with email")}
              <span className="h-px flex-1 bg-[#e5e5e5]" />
            </div>
          </>
        ) : null}

        {preview ? (
          <div className="mb-4 rounded-xl border border-srizoni-gold/60 bg-srizoni-gold/10 p-3 text-center">
            <p id="demo-logins" className="text-[12px] font-semibold text-srizoni-muted">{t("Demo login: pick one, then press Sign in")}</p>
            <div role="group" aria-labelledby="demo-logins" className="mt-2 grid grid-cols-4 gap-2">
              {DEMO_LOGINS.map((d) => (
                <button key={d.role} type="button" aria-pressed={identifier === d.email} onClick={() => { setIdentifier(d.email); setPassword(DEMO_PASSWORD); setError(""); }} className="min-h-[40px] rounded-full border border-srizoni-navy bg-white text-[13px] font-bold text-srizoni-navy hover:bg-srizoni-navy hover:text-white aria-pressed:bg-srizoni-navy aria-pressed:text-white">
                  {d.label}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <form onSubmit={submit} className="space-y-3" noValidate>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Email or phone")}</span>
            <input ref={firstField} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" required className="w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Password")}</span>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required className="w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy" />
          </label>
          {error ? <p role="alert" className="text-[13px] font-medium text-[#c0262d]">{error}</p> : null}
          <button disabled={busy || !identifier || !password} className="w-full rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white transition hover:bg-srizoni-orange-dark disabled:opacity-60">
            {busy ? t("Signing in…") : t("Sign in")}
          </button>
        </form>
        <div className="mt-4 flex justify-between text-[13px]">
          <Link href="/register" onClick={closeSignIn} className="font-semibold">{t("Create account")}</Link>
          <Link href="/forgot-password" onClick={closeSignIn} className="text-srizoni-muted">{t("Forgot password?")}</Link>
        </div>
        <p className="mt-5 text-center text-[11px] leading-relaxed text-srizoni-faint">
          {rich(t("By continuing you agree to our {terms} and {privacy}."), { terms: <Link href="/terms" className="underline">{t("Terms")}</Link>, privacy: <Link href="/privacy" className="underline">{t("Privacy Policy")}</Link> })}
        </p>
      </div>
    </div>
  );
}
