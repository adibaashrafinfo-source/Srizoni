"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import CartSummary from "@/components/cart/CartSummary";
import { cartSubtotal, useCart } from "@/store/cartStore";
import { useToast } from "@/store/toastStore";
import { useUi } from "@/store/uiStore";
import { formatPrice } from "@/lib/utils";

const DIVISIONS = ["Dhaka", "Chattogram", "Rajshahi", "Khulna", "Barishal", "Sylhet", "Rangpur", "Mymensingh"];
const METHODS = [
  { id: "bkash", label: "bKash", hint: "Send money, then our team verifies it" },
  { id: "nagad", label: "Nagad", hint: "Send money, then our team verifies it" },
  { id: "cod", label: "Cash on Delivery", hint: "Pay when your order arrives" },
] as const;

function CheckoutInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { data: session, status } = useSession();
  const openSignIn = useUi((s) => s.openSignIn);
  const show = useToast((s) => s.show);
  const { lines, clear, reprice } = useCart();
  const [mounted, setMounted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [discount, setDiscount] = useState(0);
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("cod");
  const [form, setForm] = useState({ fullName: "", phone: "", division: "Dhaka", district: "", address: "" });
  const promoCode = params.get("promo") ?? undefined;
  const subtotal = cartSubtotal(lines);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    if (session?.user?.name && !form.fullName) setForm((f) => ({ ...f, fullName: session.user.name ?? "" }));
  }, [session, form.fullName]);
  // Re-validate the promo from the cart page against the real subtotal; the order route re-checks it again.
  useEffect(() => {
    if (!promoCode || subtotal === 0) return setDiscount(0);
    fetch("/api/cart/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: promoCode, subtotal }) })
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { discount?: number } | null) => setDiscount(d?.discount ?? 0))
      .catch(() => setDiscount(0));
  }, [promoCode, subtotal]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function place() {
    setBusy(true);
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity, variantIds: l.variantIds })), paymentMethod: method, promoCode: discount > 0 ? promoCode : undefined, expectedSubtotal: subtotal, address: form }),
    });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string; orderNumber?: string; code?: string; lines?: { productId: number; variantIds?: number[]; unit: number }[] };
    if (data.code === "PRICE_CHANGED" && data.lines) reprice(data.lines);
    if (!res.ok || !data.orderNumber) return show(data.error ?? "Could not place the order", "error");
    clear();
    router.push(`/order-success?order=${encodeURIComponent(data.orderNumber)}&method=${method}`);
  }

  if (!mounted || status === "loading") return <div className="h-64" aria-busy />;
  if (lines.length === 0) return <div className="rounded-2xl bg-white py-16 text-center text-sm">Your cart is empty. <Link href="/">Continue shopping</Link></div>;
  if (!session?.user) {
    return (
      <div className="rounded-2xl bg-white py-16 text-center">
        <h1 className="text-xl font-extrabold text-srizoni-navy">Sign in to check out</h1>
        <p className="mt-1 text-sm text-srizoni-muted">Your cart is saved on this device.</p>
        <button onClick={openSignIn} className="mt-5 rounded-full bg-srizoni-orange px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark">Sign in</button>
      </div>
    );
  }

  const field = "w-full rounded-lg border border-[#ddd] bg-white px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";
  const valid = form.fullName.trim().length >= 2 && /^(?:\+?88)?01[3-9]\d{8}$/.test(form.phone.trim()) && form.district.trim().length >= 2 && form.address.trim().length >= 5;

  return (
    <div>
      <h1 className="mb-4 text-[22px] font-extrabold text-srizoni-navy">Checkout</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-5">
          <section className="space-y-3 rounded-xl border border-[#eee] bg-white p-5">
            <h2 className="font-bold">Delivery address</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Full name</span><input className={field} value={form.fullName} onChange={set("fullName")} autoComplete="name" /></label>
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Mobile number</span><input className={field} value={form.phone} onChange={set("phone")} inputMode="tel" placeholder="01XXXXXXXXX" autoComplete="tel" /></label>
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Division</span><select className={field} value={form.division} onChange={set("division")}>{DIVISIONS.map((d) => <option key={d}>{d}</option>)}</select></label>
              <label><span className="mb-1 block text-xs font-semibold text-srizoni-muted">District / area</span><input className={field} value={form.district} onChange={set("district")} /></label>
            </div>
            <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Full address</span><textarea className={field} rows={2} value={form.address} onChange={set("address")} placeholder="House, road, area" /></label>
          </section>
          <section className="space-y-2 rounded-xl border border-[#eee] bg-white p-5">
            <h2 className="font-bold">Payment method</h2>
            {METHODS.map((m) => (
              <label key={m.id} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 ${method === m.id ? "border-srizoni-navy bg-srizoni-navy/5" : "border-[#ddd]"}`}>
                <input type="radio" name="pay" checked={method === m.id} onChange={() => setMethod(m.id)} className="accent-[#1B3A7D]" />
                <span><span className="block text-sm font-bold">{m.label}</span><span className="text-[12px] text-srizoni-muted">{m.hint}</span></span>
              </label>
            ))}
          </section>
          <section className="rounded-xl border border-[#eee] bg-white p-5">
            <h2 className="mb-2 font-bold">Items ({lines.length})</h2>
            <ul className="divide-y divide-[#eee] text-[13px]">
              {lines.map((l) => <li key={l.key} className="flex justify-between gap-3 py-2"><span className="min-w-0 truncate">{l.title}{l.variant ? ` (${l.variant})` : ""} × {l.quantity}</span><span className="font-semibold">{formatPrice(l.price * l.quantity)}</span></li>)}
            </ul>
          </section>
        </div>
        <CartSummary subtotal={subtotal} discount={discount} cta={{ label: busy ? "Placing order…" : "Place order", onClick: place, disabled: busy || !valid }} />
      </div>
    </div>
  );
}

export default function CheckoutPage() {
  return <Suspense fallback={<div className="h-64" aria-busy />}><CheckoutInner /></Suspense>;
}
