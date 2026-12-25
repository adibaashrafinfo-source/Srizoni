"use client";
import { useT } from "@/components/layout/useT";
import { Truck } from "lucide-react";
import { FREE_SHIPPING_OVER } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";

export default function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const t = useT();
  const left = Math.max(0, FREE_SHIPPING_OVER - subtotal);
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_OVER) * 100);
  return (
    <div className="rounded-xl border border-[#eee] bg-white p-4">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-srizoni-navy">
        <Truck size={16} className="text-srizoni-green" />
        {left === 0 ? t("You've unlocked free shipping!") : t("Add {amount} more for free shipping").split("{amount}").flatMap((part, i, a) => (i < a.length - 1 ? [part, <b key={i} className="text-srizoni-orange">{formatPrice(left)}</b>] : [part]))}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-srizoni-bg" role="progressbar" aria-label="Progress to free shipping" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <div className="h-full rounded-full bg-srizoni-green transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
