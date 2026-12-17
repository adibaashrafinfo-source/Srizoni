import { Truck } from "lucide-react";
import { FREE_SHIPPING_OVER } from "@/lib/pricing";
import { formatPrice } from "@/lib/utils";

export default function FreeShippingBar({ subtotal }: { subtotal: number }) {
  const left = Math.max(0, FREE_SHIPPING_OVER - subtotal);
  const pct = Math.min(100, (subtotal / FREE_SHIPPING_OVER) * 100);
  return (
    <div className="rounded-xl border border-[#eee] bg-white p-4">
      <p className="flex items-center gap-2 text-[13px] font-semibold text-srizoni-navy">
        <Truck size={16} className="text-srizoni-green" />
        {left === 0 ? "You've unlocked free shipping!" : <>Add <b className="text-srizoni-orange">{formatPrice(left)}</b> more for free shipping</>}
      </p>
      <div className="mt-2 h-2 overflow-hidden rounded-full bg-srizoni-bg" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
        <div className="h-full rounded-full bg-srizoni-green transition-all" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
