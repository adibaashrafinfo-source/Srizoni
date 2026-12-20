"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Clock, Copy, Gift, ShoppingBag, X } from "lucide-react";
import SpinWheel from "./SpinWheel";
import { formatPrice } from "@/lib/utils";
import {
  SPIN_ANIMATION_MS, SPIN_POPUP_DELAY_MS, SPIN_PRIZES, markSpinClosedForSession, markSpinState, saveSpinCoupon, spinContactSchema, spinPopupAllowed, type SpinResponse,
} from "@/lib/spin-wheel";

type Step = "form" | "spinning" | "result";

/** Temu-style "spin to win" popup: opens a few seconds after the first visit, once per device until the shopper spins or says no. */
export default function SpinWheelPopup() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<Step>("form");
  const [contact, setContact] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [duration, setDuration] = useState(SPIN_ANIMATION_MS);
  const [result, setResult] = useState<SpinResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!spinPopupAllowed()) return;
    const t = setTimeout(() => { lastFocus.current = document.activeElement as HTMLElement | null; setOpen(true); }, SPIN_POPUP_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  const close = useCallback((forever = false) => {
    if (step === "spinning") return;
    if (forever) markSpinState("dismissed"); else markSpinClosedForSession();
    setOpen(false);
    lastFocus.current?.focus?.();
  }, [step]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    setTimeout(() => inputRef.current?.focus(), 50);
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, close]);

  async function spin(e: React.FormEvent) {
    e.preventDefault();
    const parsed = spinContactSchema.safeParse(contact);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Enter a valid email or mobile number");
    setError("");
    setBusy(true);
    const res = await fetch("/api/spin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ contact: parsed.data }) }).catch(() => null);
    const data = (await res?.json().catch(() => null)) as (SpinResponse & { error?: string }) | null;
    setBusy(false);
    if (!res?.ok || !data || typeof data.index !== "number") {
      if (res?.status === 409) markSpinState("spun");
      return setError(data?.error ?? "Could not spin right now. Please try again.");
    }
    // The server has already chosen the prize; land the pointer inside that slice.
    const seg = 360 / SPIN_PRIZES.length;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const ms = reduce ? 300 : SPIN_ANIMATION_MS;
    const jitter = (Math.random() - 0.5) * seg * 0.6;
    setDuration(ms);
    setStep("spinning");
    setRotation(360 * (reduce ? 1 : 6) - (data.index * seg + seg / 2) + jitter);
    markSpinState("spun");
    if (data.code && data.expiresAt && !data.preview) saveSpinCoupon({ code: data.code, label: data.title, expiresAt: data.expiresAt });
    setTimeout(() => { setResult(data); setStep("result"); }, ms + 200);
  }

  async function copy() {
    if (!result?.code) return;
    try { await navigator.clipboard.writeText(result.code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the code stays visible to copy by hand */ }
  }

  if (!open) return null;
  const won = result && result.code;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
      <div className="absolute inset-0 bg-black/60" onClick={() => close()} aria-hidden="true" />
      <div role="dialog" aria-modal="true" aria-labelledby="spin-title" className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:max-w-sm sm:rounded-3xl">
        <div className="h-1.5 bg-gradient-to-r from-srizoni-orange via-srizoni-pink to-srizoni-navy" />
        {step !== "spinning" ? (
          <button type="button" onClick={() => close()} aria-label="Close" className="absolute right-3 top-4 grid h-8 w-8 place-items-center rounded-full bg-srizoni-bg text-srizoni-muted hover:text-srizoni-ink"><X size={16} /></button>
        ) : null}

        {step === "result" && result ? (
          <div className="px-5 pb-6 pt-7 text-center" aria-live="polite">
            {won ? (
              <>
                <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-srizoni-orange text-white"><Gift size={28} /></div>
                <h2 id="spin-title" className="text-xl font-extrabold text-srizoni-navy">You won {result.title}!</h2>
                <div className="mt-4 flex items-center justify-center gap-2">
                  <span className="rounded-lg border-2 border-dashed border-srizoni-orange px-4 py-2 font-mono text-lg font-bold tracking-wider text-srizoni-ink">{result.code}</span>
                  <button type="button" onClick={copy} aria-label="Copy code" className="grid h-11 w-11 place-items-center rounded-lg bg-srizoni-orange text-white hover:bg-srizoni-orange-dark">{copied ? <Check size={18} /> : <Copy size={18} />}</button>
                </div>
                {copied ? <p className="mt-1 text-[13px] font-semibold text-srizoni-green" role="status">Code copied</p> : null}
                <ul className="mt-3 space-y-1 text-[12px] text-srizoni-muted">
                  {result.minOrder > 0 ? <li className="flex items-center justify-center gap-1"><ShoppingBag size={12} /> Minimum order {formatPrice(result.minOrder)}</li> : null}
                  {result.expiresAt ? <li className="flex items-center justify-center gap-1"><Clock size={12} /> Use by {new Date(result.expiresAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</li> : null}
                  <li>One use only. It is ready for you in the cart.</li>
                </ul>
                {result.preview ? <p className="mt-3 rounded-lg bg-srizoni-gold/15 px-3 py-2 text-[12px] font-semibold text-srizoni-gold-aa">Design preview: this code is not saved and will not work at checkout.</p> : null}
                <Link href="/search" onClick={() => close()} className="mt-5 block w-full rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark hover:text-white">Start shopping</Link>
              </>
            ) : (
              <>
                <h2 id="spin-title" className="text-xl font-extrabold text-srizoni-navy">Not this time</h2>
                <p className="mt-2 text-sm text-srizoni-muted">No prize on this spin, but there are lightning deals on every day.</p>
                <Link href="/search?sort=best-selling" onClick={() => close()} className="mt-5 block w-full rounded-full bg-srizoni-navy py-3 text-sm font-bold text-white hover:text-white">See today&apos;s deals</Link>
              </>
            )}
          </div>
        ) : (
          <div className="px-5 pb-5 pt-6 text-center">
            <h2 id="spin-title" className="pr-8 text-xl font-extrabold text-srizoni-navy">Spin to win a discount</h2>
            <p className="mt-1 text-[13px] text-srizoni-muted">Win up to 20% off or free shipping. One spin per person.</p>
            <div className="my-4"><SpinWheel rotation={rotation} durationMs={duration} /></div>
            {step === "spinning" ? (
              <p className="py-3 text-sm font-bold text-srizoni-orange" role="status">Spinning…</p>
            ) : (
              <form onSubmit={spin} className="space-y-2 text-left" noValidate>
                <label htmlFor="spin-contact" className="block text-xs font-semibold text-srizoni-muted">Email or mobile number</label>
                <input id="spin-contact" ref={inputRef} value={contact} onChange={(e) => { setContact(e.target.value); setError(""); }} autoComplete="email" inputMode="email" placeholder="you@example.com or 01XXXXXXXXX" aria-invalid={!!error} aria-describedby={error ? "spin-error" : undefined} className="w-full rounded-xl border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy" />
                {error ? <p id="spin-error" role="alert" className="text-[12px] font-semibold text-srizoni-pink">{error}</p> : null}
                <button disabled={busy} className="w-full rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Please wait…" : "Spin the wheel"}</button>
                <p className="text-center text-[11px] text-srizoni-muted">We use this only to send your code and Srizoni offers. See our <Link href="/privacy" className="underline">privacy policy</Link>.</p>
              </form>
            )}
            {step === "form" ? <button type="button" onClick={() => close(true)} className="mt-3 text-[12px] font-semibold text-srizoni-muted underline">No thanks, don&apos;t show again</button> : null}
          </div>
        )}
      </div>
    </div>
  );
}
