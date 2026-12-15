"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { CheckCircle2, Store, Wallet, Truck } from "lucide-react";
import { useToast } from "@/store/toastStore";

const CATEGORIES = ["Electronics", "Fashion", "Home & Garden", "Beauty", "Sports", "Kids", "Kitchen", "Automotive", "Pets", "Office"];

export default function SellPage() {
  const { data: session } = useSession();
  const show = useToast((s) => s.show);
  const [f, setF] = useState({ shopName: "", businessCategory: CATEGORIES[0], businessAddress: "", description: "", name: "", email: "", phone: "", password: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const field = "w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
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
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_460px]">
      <section className="rounded-2xl bg-gradient-to-br from-srizoni-navy to-srizoni-blue p-8 text-white">
        <h1 className="text-3xl font-extrabold leading-tight">Sell on Srizoni and reach customers across Bangladesh</h1>
        <p className="mt-3 text-white/85">Open your shop in minutes. We handle the storefront, you focus on your products.</p>
        <ul className="mt-6 space-y-4 text-[14px]">
          <li className="flex gap-3"><Store className="shrink-0 text-srizoni-orange" /><span><b>Your own shop page</b><br />Products, reviews and ratings in one place.</span></li>
          <li className="flex gap-3"><Wallet className="shrink-0 text-srizoni-orange" /><span><b>Low commission</b><br />Transparent per-sale commission, paid out in regular batches.</span></li>
          <li className="flex gap-3"><Truck className="shrink-0 text-srizoni-orange" /><span><b>Easy fulfilment</b><br />Orders appear in your dashboard with the customer&apos;s delivery details.</span></li>
        </ul>
      </section>
      <form onSubmit={submit} className="space-y-3 rounded-2xl bg-white p-6">
        <h2 className="text-lg font-extrabold text-srizoni-navy">Seller registration</h2>
        {!session?.user ? (
          <>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Your name</span><input className={field} value={f.name} onChange={set("name")} required /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Email</span><input className={field} type="email" value={f.email} onChange={set("email")} required /></label>
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Mobile</span><input className={field} value={f.phone} onChange={set("phone")} placeholder="01XXXXXXXXX" /></label>
            </div>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Password (8+ characters)</span><input className={field} type="password" value={f.password} onChange={set("password")} required minLength={8} /></label>
          </>
        ) : <p className="text-[13px] text-srizoni-muted">Applying as <b>{session.user.email}</b></p>}
        <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Shop name</span><input className={field} value={f.shopName} onChange={set("shopName")} required minLength={3} /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Business category</span><select className={field} value={f.businessCategory} onChange={set("businessCategory")}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Business address</span><textarea className={field} rows={2} value={f.businessAddress} onChange={set("businessAddress")} required minLength={5} /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">About your shop (optional)</span><textarea className={field} rows={3} value={f.description} onChange={set("description")} maxLength={1000} /></label>
        <button disabled={busy} className="w-full rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Submitting…" : "Submit application"}</button>
      </form>
    </div>
  );
}
