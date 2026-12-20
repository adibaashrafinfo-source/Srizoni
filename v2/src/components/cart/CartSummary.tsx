"use client";
import { useT } from "@/components/layout/useT";
import Link from "next/link";
import { formatPrice } from "@/lib/utils";
import { shippingFor } from "@/lib/pricing";

export function cartTotals(subtotal: number, discount: number, freeShipping = false) {
  const shipping = shippingFor(subtotal, freeShipping);
  return { shipping, total: Math.max(0, subtotal - discount) + shipping };
}

export default function CartSummary({ subtotal, discount, freeShipping = false, children, cta }: { subtotal: number; discount: number; freeShipping?: boolean; children?: React.ReactNode; cta: { label: string; href?: string; onClick?: () => void; disabled?: boolean } }) {
  const t = useT();
  const { shipping, total } = cartTotals(subtotal, discount, freeShipping);
  const row = "flex justify-between text-[14px]";
  const btn = "block w-full rounded-full bg-srizoni-orange py-3 text-center text-sm font-bold text-white hover:bg-srizoni-orange-dark hover:text-white disabled:opacity-60";
  return (
    <aside className="sticky top-20 space-y-4 rounded-xl border border-[#eee] bg-white p-5">
      <h2 className="text-lg font-extrabold text-srizoni-ink">{t("Order Summary")}</h2>
      <div className="space-y-2">
        <div className={row}><span className="text-srizoni-muted">{t("Subtotal")}</span><span className="font-semibold">{formatPrice(subtotal)}</span></div>
        <div className={row}><span className="text-srizoni-muted">{t("Shipping")}</span><span className="font-semibold text-srizoni-green">{shipping === 0 ? t("Free") : formatPrice(shipping)}</span></div>
        <div className={row}><span className="text-srizoni-muted">{t("Estimated tax")}</span><span className="font-semibold">{formatPrice(0)}</span></div>
        {discount > 0 ? <div className={row}><span className="text-srizoni-muted">{t("Discount")}</span><span className="font-semibold text-srizoni-green">-{formatPrice(discount)}</span></div> : null}
      </div>
      <div className="flex items-baseline justify-between border-t border-[#eee] pt-3">
        <span className="font-bold">{t("Total")}</span>
        <span className="text-[22px] font-extrabold text-srizoni-orange">{formatPrice(total)}</span>
      </div>
      {children}
      {cta.href ? <Link href={cta.href} className={btn}>{cta.label}</Link> : <button onClick={cta.onClick} disabled={cta.disabled} className={btn}>{cta.label}</button>}
      <div className="flex flex-wrap justify-center gap-1.5">
        {["VISA", "bKash", "Nagad", "COD"].map((p) => <span key={p} className="rounded border border-[#ddd] px-2 py-0.5 text-[10px] font-bold text-srizoni-muted">{p}</span>)}
      </div>
    </aside>
  );
}
