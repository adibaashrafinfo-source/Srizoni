"use client";
import { useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { CheckCircle2, Check } from "lucide-react";
import { useToast } from "@/store/toastStore";

const CATEGORIES = ["Electronics", "Fashion", "Home & Garden", "Beauty", "Sports", "Kids", "Kitchen", "Automotive", "Pets", "Office"];
const field = "w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";

export default function SellForm() {
  const { data: session } = useSession();
  const show = useToast((s) => s.show);
  const formRef = useRef<HTMLFormElement>(null);
  const [f, setF] = useState({ shopName: "", businessCategory: CATEGORIES[0], businessAddress: "", description: "", name: "", email: "", phone: "", password: "" });
  const [agree, setAgree] = useState(false);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));

  // Signed-in people already have an account, so they skip the first step.
  const steps = session?.user ? ["Your shop", "Review"] : ["Your account", "Your shop", "Review"];
  const current = Math.min(step, steps.length - 1);
  const label = steps[current];
  const last = current === steps.length - 1;

  function next() {
    // Only the current step's fields are on screen, so this validates just those.
    if (!formRef.current?.reportValidity()) return;
    setStep(current + 1);
    document.getElementById("apply")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!last) return next();
    if (!agree) return show("Please accept the seller terms to continue", "error");
    setBusy(true);
    const body: Record<string, string> = { shopName: f.shopName, businessCategory: f.businessCategory, businessAddress: f.businessAddress, description: f.description };
    if (!session?.user) Object.assign(body, { name: f.name, email: f.email, phone: f.phone || undefined, password: f.password });
    const res = await fetch("/api/seller/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Could not submit the application", "error");
    setDone(true);
  }

  if (done) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl bg-white p-10 text-center">
        <CheckCircle2 size={56} className="mx-auto text-srizoni-green" />
        <h1 className="mt-3 text-2xl font-extrabold text-srizoni-navy">Application received</h1>
        <p className="mt-2 text-sm text-srizoni-muted">Our team will review your shop. You can sign in as a seller once it is approved.</p>
        <ol className="mx-auto mt-5 max-w-xs space-y-1.5 text-left text-[13px] text-srizoni-ink">
          <li className="flex items-center gap-2"><Check size={14} className="text-srizoni-green" />Application sent</li>
          <li className="flex items-center gap-2 text-srizoni-muted"><span className="grid h-3.5 w-3.5 place-items-center rounded-full border border-srizoni-faint text-[8px]">2</span>We review your shop</li>
          <li className="flex items-center gap-2 text-srizoni-muted"><span className="grid h-3.5 w-3.5 place-items-center rounded-full border border-srizoni-faint text-[8px]">3</span>Sign in and add your first product</li>
        </ol>
      </div>
    );
  }

  return (
    <div id="apply" className="scroll-mt-24">
      <form ref={formRef} onSubmit={submit} noValidate={false} className="mx-auto max-w-xl space-y-4 rounded-2xl bg-white p-6 shadow-sm">
        <h2 className="text-lg font-extrabold text-srizoni-navy">Seller registration</h2>
        <ol className="flex items-center gap-2" aria-label="Registration steps">
          {steps.map((s, i) => (
            <li key={s} className="flex flex-1 items-center gap-2" aria-current={i === current ? "step" : undefined}>
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[12px] font-bold ${i < current ? "bg-srizoni-green text-white" : i === current ? "bg-srizoni-orange text-white" : "bg-srizoni-bg text-srizoni-faint"}`}>{i < current ? <Check size={14} /> : i + 1}</span>
              <span className={`text-[12px] ${i === current ? "font-bold text-srizoni-navy" : "text-srizoni-muted"}`}>{s}</span>
              {i < steps.length - 1 ? <span className={`h-0.5 flex-1 ${i < current ? "bg-srizoni-green" : "bg-[#ddd]"}`} aria-hidden /> : null}
            </li>
          ))}
        </ol>

        {label === "Your account" ? (
          <div className="space-y-3">
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Your name</span><input className={field} value={f.name} onChange={set("name")} required /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Email</span><input className={field} type="email" value={f.email} onChange={set("email")} required /></label>
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Mobile</span><input className={field} value={f.phone} onChange={set("phone")} placeholder="01XXXXXXXXX" /></label>
            </div>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Password (8+ characters)</span><input className={field} type="password" value={f.password} onChange={set("password")} required minLength={8} /></label>
          </div>
        ) : null}

        {label === "Your shop" ? (
          <div className="space-y-3">
            {session?.user ? <p className="text-[13px] text-srizoni-muted">Applying as <b>{session.user.email}</b></p> : null}
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Shop name</span><input className={field} value={f.shopName} onChange={set("shopName")} required minLength={3} /></label>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Business category</span><select className={field} value={f.businessCategory} onChange={set("businessCategory")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Business address</span><textarea className={field} rows={2} value={f.businessAddress} onChange={set("businessAddress")} required minLength={5} /></label>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">About your shop (optional)</span><textarea className={field} rows={3} value={f.description} onChange={set("description")} maxLength={1000} /></label>
          </div>
        ) : null}

        {label === "Review" ? (
          <div className="space-y-3">
            <dl className="divide-y divide-[#eee] rounded-xl border border-[#eee] text-[13px]">
              {([
                session?.user ? ["Account", session.user.email ?? ""] : ["Name", f.name], ...(session?.user ? [] : [["Email", f.email]]),
                ["Shop name", f.shopName], ["Category", f.businessCategory], ["Address", f.businessAddress],
              ] as [string, string][]).map(([k, v]) => <div key={k} className="grid grid-cols-3 gap-2 px-3 py-2"><dt className="font-semibold text-srizoni-muted">{k}</dt><dd className="col-span-2 break-words">{v}</dd></div>)}
            </dl>
            <label className="flex items-start gap-2 text-[13px]"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-0.5" /><span>I agree to the <a href="/terms" target="_blank" rel="noreferrer">seller terms</a>: a commission is taken per sale and payouts are paid in batches with a reference number.</span></label>
          </div>
        ) : null}

        <div className="flex gap-3">
          {current > 0 ? <button type="button" onClick={() => setStep(current - 1)} className="rounded-full border border-srizoni-navy px-6 py-3 text-sm font-bold text-srizoni-navy hover:bg-srizoni-bg">Back</button> : null}
          {last
            ? <button disabled={busy} className="flex-1 rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Submitting…" : "Submit application"}</button>
            : <button type="button" onClick={next} className="flex-1 rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark">Continue</button>}
        </div>
      </form>
    </div>
  );
}
