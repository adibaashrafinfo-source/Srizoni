"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Clock, Copy, Gift, ShieldCheck, ShoppingBag, Sparkles, X } from "lucide-react";
import SpinWheel from "./SpinWheel";
import { useUi } from "@/store/uiStore";
import { formatPrice } from "@/lib/utils";
import {
  SPIN_ANIMATION_MS, SPIN_POPUP_DELAY_MS, SPIN_PRIZES, markSpinClosedForSession, markSpinState, readLastSpin, saveLastSpin, saveSpinCoupon, spinContactSchema, spinPopupAllowed, type SpinResponse,
} from "@/lib/spin-wheel";

type Step = "form" | "spinning" | "result";

const CONFETTI = ["bg-srizoni-gold", "bg-srizoni-pink", "bg-white", "bg-srizoni-mint", "bg-srizoni-orange-bright", "bg-srizoni-blue"];

/** Falling confetti for a win. Pure CSS; hidden for people who ask for less motion. */
function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-0 h-full overflow-hidden motion-reduce:hidden" aria-hidden="true">
      {Array.from({ length: 30 }, (_, i) => (
        <span key={i} className={`spin-confetti absolute top-0 block rounded-[2px] ${CONFETTI[i % CONFETTI.length]}`} style={{ left: `${(i * 37) % 100}%`, width: 6 + (i % 3) * 3, height: 9 + (i % 4) * 2, animationDelay: `${(i % 10) * 0.12}s`, animationDuration: `${2.2 + (i % 5) * 0.35}s` }} />
      ))}
    </div>
  );
}

function Sparkle({ className }: { className: string }) {
  return <svg viewBox="0 0 24 24" className={`spin-twinkle absolute h-4 w-4 fill-srizoni-gold ${className}`} aria-hidden="true"><path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" /></svg>;
}

/** Small spinning wheel used on the launcher button. */
function MiniWheel({ turning }: { turning: boolean }) {
  const seg = 360 / SPIN_PRIZES.length;
  const pt = (deg: number) => { const a = ((deg - 90) * Math.PI) / 180; return [Math.cos(a) * 46, Math.sin(a) * 46]; };
  return (
    <svg viewBox="-50 -50 100 100" className={`h-full w-full ${turning ? "spin-launch" : ""}`} aria-hidden="true">
      {SPIN_PRIZES.map((p, i) => { const [x1, y1] = pt(i * seg); const [x2, y2] = pt((i + 1) * seg); return <path key={p.key} d={`M0 0 L${x1} ${y1} A46 46 0 0 1 ${x2} ${y2} Z`} className={`${p.fill} stroke-white`} strokeWidth="2" />; })}
      <circle r="11" className="fill-srizoni-navy-dark stroke-white" strokeWidth="3" />
    </svg>
  );
}

/** Spin-to-win popup: opens a few seconds after the first visit, once per device, never over signing in. A small wheel button at the bottom-left opens it again. */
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
  const [spun, setSpun] = useState(false); // the launcher keeps turning until the shopper has played
  const inputRef = useRef<HTMLInputElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  // Never on top of signing in: not on /signin and not while the sign-in window is open (the wait restarts after it closes).
  const signInOpen = useUi((s) => s.signInOpen);
  const signingIn = usePathname() === "/signin" || signInOpen;

  useEffect(() => setSpun(!!readLastSpin()), []);
  useEffect(() => {
    if (signingIn || !spinPopupAllowed()) return;
    const t = setTimeout(() => { lastFocus.current = document.activeElement as HTMLElement | null; setOpen(true); }, SPIN_POPUP_DELAY_MS);
    return () => clearTimeout(t);
  }, [signingIn]);

  // The small button at the bottom-left brings the wheel back: the form if they have not spun, otherwise their result.
  function reopen() {
    lastFocus.current = document.activeElement as HTMLElement | null;
    const last = readLastSpin();
    setCopied(false); setError("");
    if (last) { setResult(last); setStep("result"); } else { setResult(null); setStep("form"); }
    setOpen(true);
  }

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
    saveLastSpin(data);
    setSpun(true);
    if (data.code && data.expiresAt && !data.preview) saveSpinCoupon({ code: data.code, label: data.title, expiresAt: data.expiresAt });
    setTimeout(() => { setResult(data); setStep("result"); }, ms + 200);
  }

  async function copy() {
    if (!result?.code) return;
    try { await navigator.clipboard.writeText(result.code); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* the code stays visible to copy by hand */ }
  }

  const launcher = (
    <button
      type="button"
      onClick={reopen}
      aria-hidden={open || undefined}
      tabIndex={open ? -1 : 0}
      aria-label={spun ? "Show my spin wheel prize" : "Spin to win a discount"}
      className="spin-gold fixed bottom-20 left-3 z-40 grid h-[52px] w-[52px] place-items-center rounded-full p-[3px] shadow-xl ring-2 ring-white md:bottom-5 md:left-5 md:h-16 md:w-16"
    >
      <span className="block h-full w-full overflow-hidden rounded-full bg-white"><MiniWheel turning={!spun} /></span>
      {spun ? <span className="absolute -right-0.5 -top-0.5 grid h-5 w-5 place-items-center rounded-full bg-srizoni-green text-white ring-2 ring-white"><Gift size={11} aria-hidden="true" /></span> : <span className="absolute -right-1 -top-1 rounded-full bg-srizoni-pink px-1.5 py-0.5 text-[9px] font-extrabold uppercase text-white ring-2 ring-white">Win</span>}
    </button>
  );
  if (!open) return launcher;
  const won = result && result.code;
  const field = "w-full rounded-xl border border-white/30 bg-white px-3.5 py-3 text-sm text-srizoni-ink outline-none placeholder:text-srizoni-faint focus:border-srizoni-gold focus:ring-2 focus:ring-srizoni-gold/60";
  return (
    <>
      {launcher}
      <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
        <div className="absolute inset-0 bg-srizoni-navy-dark/80 backdrop-blur-sm" onClick={() => close()} aria-hidden="true" />
        <div role="dialog" aria-modal="true" aria-labelledby="spin-title" className="spin-panel spin-pop relative max-h-[94vh] w-full overflow-y-auto rounded-t-[28px] text-white shadow-2xl ring-1 ring-white/20 sm:max-w-[380px] sm:rounded-[28px]">
          <div className="spin-gold h-1.5" />
          <Sparkle className="left-6 top-10" /><Sparkle className="right-8 top-24 [animation-delay:0.8s]" /><Sparkle className="left-9 top-[46%] [animation-delay:1.4s]" /><Sparkle className="right-6 top-[40%] [animation-delay:0.4s]" />
          {step !== "spinning" ? (
            <button type="button" onClick={() => close()} aria-label="Close" className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white hover:bg-white/25"><X size={18} /></button>
          ) : null}

          {step === "result" && result ? (
            <div className="relative px-5 pb-6 pt-8 text-center" aria-live="polite">
              {won ? <Confetti /> : null}
              {won ? (
                <>
                  <p className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-srizoni-gold/60 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-srizoni-gold"><Sparkles size={12} aria-hidden="true" /> Congratulations</p>
                  <h2 id="spin-title" className="mt-3 text-[26px] font-extrabold leading-tight">You won <span className="spin-gold-text">{result.title}</span>!</h2>
                  {/* Coupon ticket */}
                  <div className="relative mx-auto mt-5 rounded-2xl bg-white px-4 pb-4 pt-5 text-srizoni-ink shadow-xl">
                    <span className="absolute -left-2.5 top-[58%] h-5 w-5 rounded-full bg-srizoni-navy" aria-hidden="true" />
                    <span className="absolute -right-2.5 top-[58%] h-5 w-5 rounded-full bg-srizoni-navy" aria-hidden="true" />
                    <p className="text-[11px] font-bold uppercase tracking-widest text-srizoni-muted">Your code</p>
                    <div className="mt-2 flex items-center justify-center gap-2">
                      <span className="rounded-lg border-2 border-dashed border-srizoni-orange bg-srizoni-orange/[0.03] px-3 py-2 font-mono text-[19px] font-extrabold tracking-wider">{result.code}</span>
                      <button type="button" onClick={copy} aria-label="Copy code" className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-srizoni-navy text-white hover:bg-srizoni-navy-dark">{copied ? <Check size={18} /> : <Copy size={18} />}</button>
                    </div>
                    {copied ? <p className="mt-1 text-[13px] font-semibold text-srizoni-green" role="status">Code copied</p> : null}
                    <div className="my-3 border-t-2 border-dashed border-[#e5e7eb]" />
                    <ul className="space-y-1 text-[12px] text-srizoni-muted">
                      {result.minOrder > 0 ? <li className="flex items-center justify-center gap-1.5"><ShoppingBag size={13} aria-hidden="true" /> Minimum order {formatPrice(result.minOrder)}</li> : null}
                      {result.expiresAt ? <li className="flex items-center justify-center gap-1.5"><Clock size={13} aria-hidden="true" /> Use by {new Date(result.expiresAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</li> : null}
                      <li className="flex items-center justify-center gap-1.5"><ShieldCheck size={13} aria-hidden="true" /> One use only. Ready for you in the cart.</li>
                    </ul>
                  </div>
                  {result.preview ? <p className="mt-3 rounded-lg bg-srizoni-gold/20 px-3 py-2 text-[12px] font-semibold text-white">Design preview: this code is not saved and will not work at checkout.</p> : null}
                  <Link href="/search" onClick={() => close()} className="spin-gold spin-shine mt-5 block w-full rounded-full py-3.5 text-sm font-extrabold text-srizoni-ink shadow-lg hover:text-srizoni-ink">Start shopping</Link>
                </>
              ) : (
                <>
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/15 text-srizoni-gold"><Gift size={30} aria-hidden="true" /></div>
                  <h2 id="spin-title" className="mt-4 text-2xl font-extrabold">{result.expired ? "Prize expired" : "Not this time"}</h2>
                  <p className="mt-2 text-sm text-white/80">{result.expired ? "Your spin prize has expired. There are lightning deals on every day." : "No prize on this spin, but there are lightning deals on every day."}</p>
                  <Link href="/search?sort=best-selling" onClick={() => close()} className="spin-gold spin-shine mt-5 block w-full rounded-full py-3.5 text-sm font-extrabold text-srizoni-ink shadow-lg hover:text-srizoni-ink">See today&apos;s deals</Link>
                </>
              )}
            </div>
          ) : (
            <div className="relative px-5 pb-5 pt-7 text-center">
              <p className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-srizoni-gold/60 px-3 py-1 text-[11px] font-extrabold uppercase tracking-widest text-srizoni-gold"><Sparkles size={12} aria-hidden="true" /> One free spin</p>
              <h2 id="spin-title" className="mt-3 text-[28px] font-extrabold leading-[1.1]"><span className="spin-gold-text">Spin to win</span> <span className="block text-[18px] font-bold text-white">a discount</span></h2>
              <p className="mt-1.5 text-[13px] text-white/80">Win up to 20% off or free shipping.</p>
              <div className="my-5"><SpinWheel rotation={rotation} durationMs={duration} spinning={step === "spinning"} /></div>
              {step === "spinning" ? (
                <p className="py-3 text-sm font-extrabold tracking-wide text-srizoni-gold" role="status">Spinning…</p>
              ) : (
                <form onSubmit={spin} className="space-y-2.5 rounded-2xl bg-white/10 p-3.5 text-left ring-1 ring-white/20" noValidate>
                  <label htmlFor="spin-contact" className="block text-xs font-semibold text-white/90">Email or mobile number</label>
                  <input id="spin-contact" ref={inputRef} value={contact} onChange={(e) => { setContact(e.target.value); setError(""); }} autoComplete="email" inputMode="email" placeholder="you@example.com or 01XXXXXXXXX" aria-invalid={!!error} aria-describedby={error ? "spin-error" : undefined} className={field} />
                  {error ? <p id="spin-error" role="alert" className="rounded-lg bg-white px-3 py-1.5 text-[12px] font-semibold text-srizoni-pink">{error}</p> : null}
                  <button disabled={busy} className="spin-gold spin-shine w-full rounded-full py-3.5 text-[15px] font-extrabold text-srizoni-ink shadow-lg disabled:opacity-60">{busy ? "Please wait…" : "Spin the wheel"}</button>
                </form>
              )}
              {step === "form" ? (
                <>
                  <ul className="mt-4 flex justify-center gap-4 text-[11px] font-semibold text-white/80">
                    <li className="flex items-center gap-1"><Sparkles size={12} className="text-srizoni-gold" aria-hidden="true" /> Free to play</li>
                    <li className="flex items-center gap-1"><Clock size={12} className="text-srizoni-gold" aria-hidden="true" /> Valid 72 hours</li>
                    <li className="flex items-center gap-1"><ShieldCheck size={12} className="text-srizoni-gold" aria-hidden="true" /> One use</li>
                  </ul>
                  <p className="mt-3 text-[11px] text-white/70">We use this only to send your code and Srizoni offers. See our <Link href="/privacy" className="font-semibold text-white underline hover:text-srizoni-gold">privacy policy</Link>.</p>
                  <button type="button" onClick={() => close(true)} className="mt-2 text-[12px] font-semibold text-white/80 underline hover:text-white">No thanks, don&apos;t show again</button>
                </>
              ) : null}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
