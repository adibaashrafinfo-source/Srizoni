"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import CartSummary, { cartTotals } from "@/components/cart/CartSummary";
import { cartSubtotal, useCart } from "@/store/cartStore";
import { useT } from "@/components/layout/useT";
import { rich } from "@/lib/rich";
import { useToast } from "@/store/toastStore";
import { useUi } from "@/store/uiStore";
import { formatPrice } from "@/lib/utils";
import { DIVISIONS, MAX_ADDRESSES, type SavedAddress } from "@/lib/address";

const METHODS = [
  { id: "bkash", label: "bKash", hint: "Send money, then our team verifies it" },
  { id: "nagad", label: "Nagad", hint: "Send money, then our team verifies it" },
  { id: "cod", label: "Cash on Delivery", hint: "Pay when your order arrives" },
] as const;

function CheckoutInner() {
  const t = useT();
  const router = useRouter();
  const params = useSearchParams();
  const { data: session, status } = useSession();
  const openSignIn = useUi((s) => s.openSignIn);
  const show = useToast((s) => s.show);
  const { lines, clear, reprice } = useCart();
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [promoOk, setPromoOk] = useState(false);
  const [freeShip, setFreeShip] = useState(false);
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("cod");
  const [pay, setPay] = useState({ sender: "", reference: "" });
  const [numbers, setNumbers] = useState<{ bkash: string | null; nagad: string | null }>({ bkash: null, nagad: null });
  const [form, setForm] = useState({ fullName: "", phone: "", division: "Dhaka", district: "", address: "" });
  const [saved, setSaved] = useState<SavedAddress[]>([]);
  const [pickedId, setPickedId] = useState("");
  const [saveIt, setSaveIt] = useState(false);
  const promoCode = params.get("promo") ?? undefined;
  const subtotal = cartSubtotal(lines);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    fetch("/api/payment-info").then((r) => (r.ok ? r.json() : null)).then((d) => d && setNumbers(d)).catch(() => {});
  }, []);
  // Saved delivery addresses: the default one fills the form straight away.
  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/account/addresses").then((r) => (r.ok ? r.json() : null)).then((d: { addresses?: SavedAddress[] } | null) => {
      const list = d?.addresses ?? [];
      setSaved(list);
      const def = list.find((a) => a.isDefault);
      if (def) { setPickedId(String(def.id)); setForm({ fullName: def.fullName, phone: def.phone, division: def.division, district: def.district, address: def.address }); }
    }).catch(() => {});
  }, [session?.user]);
  useEffect(() => {
    if (session?.user?.name && !form.fullName) setForm((f) => ({ ...f, fullName: session.user.name ?? "" }));
  }, [session, form.fullName]);
  // Re-validate the promo from the cart page against the real subtotal; the order route re-checks it again.
  useEffect(() => {
    const reset = () => { setDiscount(0); setPromoOk(false); setFreeShip(false); };
    if (!promoCode || subtotal === 0) return reset();
    fetch("/api/cart/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoCode, subtotal }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { discount?: number; freeShipping?: boolean } | null) => { if (!d) return reset(); setDiscount(d.discount ?? 0); setFreeShip(!!d.freeShipping); setPromoOk(true); })
      .catch(reset);
  }, [promoCode, subtotal]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function place() {
    setBusy(true);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, variantIds: l.variantIds })), paymentMethod: method, promoCode: promoOk ? promoCode : undefined, expectedSubtotal: subtotal, address: form, ...(method !== "cod" ? { paymentSender: pay.sender, paymentReference: pay.reference } : {}) }),
    });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string; orderNumber?: string; code?: string; lines?: { productId: number; variantIds?: number[]; unit: number }[] };
    if (data.code === "PRICE_CHANGED" && data.lines) reprice(data.lines);
    if (!res.ok || !data.orderNumber) return show(data.error ?? t("Could not place the order"), "error");
    // "Save this address" is a convenience only: a failure here must never block the order that was just placed.
    if (saveIt && !pickedId) await fetch("/api/account/addresses", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, label: form.district.slice(0, 40) || "Home", isDefault: saved.length === 0 }) }).catch(() => {});
    clear();
    router.push(`/order-success?order=${encodeURIComponent(data.orderNumber)}&method=${method}`);
  }

  if (!mounted || status === "loading") return <div className="h-64" aria-busy />;
  if (lines.length === 0) return <div className="rounded-2xl bg-white py-16 text-center text-sm">{t("Your cart is empty.")} <Link href="/">{t("Continue shopping")}</Link></div>;
  if (!session?.user) {
    return (
      <div className="rounded-2xl bg-white py-16 text-center">
        <h1 className="text-xl font-extrabold text-srizoni-navy">{t("Sign in to check out")}</h1>
        <p className="mt-1 text-sm text-srizoni-muted">{t("Your cart is saved on this device.")}</p>
        <button onClick={openSignIn} className="mt-5 rounded-full bg-srizoni-orange px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark">{t("Sign in")}</button>
      </div>
    );
  }

  const field = "w-full rounded-lg border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";
  const wallet = method !== "cod";
  const walletValid = !wallet || (/^(\+?88)?01[3-9]\d{8}$/.test(pay.sender.trim()) && /^[A-Za-z0-9]{6,40}$/.test(pay.reference.trim()));
  const valid = walletValid && form.fullName.trim().length >= 2 && /^(?:\+?88)?01[3-9]\d{8}$/.test(form.phone.trim()) && form.district.trim().length >= 2 && form.address.trim().length >= 5;

  return (
    <div>
      <h1 className="mb-4 text-[22px] font-extrabold text-srizoni-navy">{t("Checkout")}</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="space-y-3 rounded-xl border border-[#eee] bg-white p-5">
            <h2 className="font-bold">{t("Delivery address")}</h2>
            {saved.length > 0 ? (
              <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Use a saved address")}</span>
                <select className={field} value={pickedId} onChange={(e) => {
                  setPickedId(e.target.value);
                  const a = saved.find((x) => String(x.id) === e.target.value);
                  if (a) setForm({ fullName: a.fullName, phone: a.phone, division: a.division, district: a.district, address: a.address });
                  else setForm((f) => ({ ...f, address: "", district: "" }));
                }}>
                  <option value="">{t("Enter a new address")}</option>
                  {saved.map((a) => <option key={a.id} value={a.id}>{a.label} · {a.address.slice(0, 40)}</option>)}
                </select>
              </label>
            ) : null}
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Full name")}</span><input className={field} value={form.fullName} onChange={set("fullName")} autoComplete="name" /></label>
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Mobile number")}</span><input className={field} value={form.phone} onChange={set("phone")} inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="tel" /></label>
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Division")}</span><select className={field} value={form.division} onChange={set("division")}>{DIVISIONS.map((d) => <option key={d}>{d}</option>)}</select></label>
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("District / area")}</span><input className={field} value={form.district} onChange={set("district")} /></label>
            </div>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Full address")}</span><textarea className={field} rows={2} value={form.address} onChange={set("address")} placeholder={t("House, road, area")} /></label>
            {!pickedId && saved.length < MAX_ADDRESSES ? <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={saveIt} onChange={(e) => setSaveIt(e.target.checked)} className="accent-[#1B3A7D]" /> {t("Save this address for next time")}</label> : null}
          </section>
          <section className="space-y-2 rounded-xl border border-[#eee] bg-white p-5">
            <h2 className="font-bold">{t("Payment method")}</h2>
            {METHODS.map((m) => (
              <label key={m.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${method === m.id ? "border-srizoni-navy bg-srizoni-navy/5" : "border-[#ddd]"}`}>
                <input type="radio" name="pay" checked={method === m.id} onChange={() => setMethod(m.id)} className="accent-[#1B3A7D]" />
                <span><span className="block text-sm font-bold">{t(m.label)}</span><span className="text-[12px] text-srizoni-muted">{t(m.hint)}</span></span>
              </label>
            ))}
            {wallet ? (
              <div className="mt-2 space-y-3 rounded-lg bg-srizoni-bg p-4">
                <p className="text-[13px] leading-6">
                  {rich(t("1. Send {amount} by {wallet} (Send Money){to}."), {
                    amount: <b>{formatPrice(cartTotals(subtotal, discount, freeShip).total)}</b>,
                    wallet: method === "bkash" ? "bKash" : "Nagad",
                    to: numbers[method as "bkash" | "nagad"] ? rich(t(" to {number}"), { number: <b>{numbers[method as "bkash" | "nagad"]}</b> }) : null,
                  })}<br />
                  {t("2. Enter the number you paid from and the transaction ID from the payment message. We check it before confirming your order.")}
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Number you paid from")}</span><input className={field} value={pay.sender} onChange={(e) => setPay({ ...pay, sender: e.target.value })} inputMode="tel" placeholder="01XXXXXXXXX" /></label>
                  <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{t("Transaction ID (TrxID)")}</span><input className={`${field} uppercase`} value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} placeholder="e.g. 9H7A5K2L1M" maxLength={40} /></label>
                </div>
              </div>
            ) : null}
          </section>
          <section className="rounded-xl border border-[#eee] bg-white p-5">
            <h2 className="mb-2 font-bold">{t("Items ({n})", { n: lines.length })}</h2>
            <ul className="divide-y divide-[#eee] text-[13px]">
              {lines.map((l) => <li key={l.key} className="flex justify-between gap-3 py-2"><span className="min-w-0 truncate">{l.title}{l.variant ? ` (${l.variant})` : ""} × {l.quantity}</span><span className="font-semibold">{formatPrice(l.price * l.quantity)}</span></li>)}
            </ul>
          </section>
        </div>
        <CartSummary subtotal={subtotal} discount={discount} freeShipping={freeShip} cta={{ label: busy ? t("Placing order…") : t("Place order"), onClick: place, disabled: busy || !valid }} />
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return <Suspense fallback={<div className="h-64" aria-busy />}><CheckoutInner /></Suspense>;
}
