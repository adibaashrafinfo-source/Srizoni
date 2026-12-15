import { formatPrice } from "@/lib/utils";
import DiscountBadge from "@/components/ui/DiscountBadge";

const NOW = { sm: "text-base", md: "text-lg", lg: "text-[28px]" } as const;

export default function PriceDisplay({ price, originalPrice, discount, size = "md" }: { price: number; originalPrice?: number; discount?: number; size?: keyof typeof NOW }) {
  return (
    <div className="flex flex-wrap items-baseline gap-1.5">
      <span className={`${NOW[size]} font-extrabold text-srizoni-orange`}>{formatPrice(price)}</span>
      {originalPrice && originalPrice > price ? <span className="text-xs text-srizoni-faint line-through">{formatPrice(originalPrice)}</span> : null}
      {discount && size === "lg" ? <DiscountBadge percent={discount} /> : null}
    </div>
  );
}
