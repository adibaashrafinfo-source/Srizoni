"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import FreeShippingBar from "@/components/cart/FreeShippingBar";
import CartItem from "@/components/cart/CartItem";
import CartSummary from "@/components/cart/CartSummary";
import PromoCodeInput, { type AppliedPromo } from "@/components/cart/PromoCodeInput";
import { useT } from "@/components/layout/useT";
import { cartSubtotal, selectCount, useCart } from "@/store/cartStore";

export default function CartPage() {
  const t = useT();
  const lines = useCart((s) => s.lines);
  const count = useCart(selectCount);
  const [mounted, setMounted] = useState(false);
  const [promo, setPromo] = useState<AppliedPromo | null>(null);
  useEffect(() => setMounted(true), []);

  const subtotal = cartSubtotal(lines);
  // A discount computed for an old subtotal is stale once the cart changes — drop it and let the shopper re-apply.
  useEffect(() => setPromo(null), [subtotal]);

  if (!mounted) return <div className="h-64" aria-busy />;
  if (lines.length === 0) {
    return (
      <div className="rounded-2xl bg-white py-20 text-center">
        <ShoppingBag size={48} className="mx-auto text-srizoni-faint" />
        <h1 className="mt-4 text-xl font-extrabold text-srizoni-navy">{t("Your cart is empty")}</h1>
        <p className="mt-1 text-sm text-srizoni-muted">{t("Looks like you haven't added anything yet.")}</p>
        <Link href="/" className="mt-5 inline-block rounded-full bg-srizoni-orange px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark hover:text-white">{t("Continue shopping")}</Link>
      </div>
    );
  }

  return (
    <div>
      <h1 className="mb-4 text-[22px] font-extrabold text-srizoni-navy">{t(count === 1 ? "Shopping Cart ({n} item)" : "Shopping Cart ({n} items)", { n: count })}</h1>
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="space-y-3"><FreeShippingBar subtotal={subtotal} />{lines.map((l) => <CartItem key={l.key} line={l} />)}</div>
        <CartSummary subtotal={subtotal} discount={promo?.discount ?? 0} freeShipping={promo?.freeShipping} cta={{ label: t("Proceed to Checkout"), href: promo ? `/checkout?promo=${encodeURIComponent(promo.code)}` : "/checkout" }}>
          <PromoCodeInput subtotal={subtotal} applied={promo} onApply={setPromo} onClear={() => setPromo(null)} />
        </CartSummary>
      </div>
    </div>
  );
}
