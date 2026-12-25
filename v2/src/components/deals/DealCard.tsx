import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import CountdownTimer from "@/components/deals/CountdownTimer";
import ProgressBar from "@/components/ui/ProgressBar";
import PriceDisplay from "@/components/ui/PriceDisplay";
import DiscountBadge from "@/components/ui/DiscountBadge";
import type { DealData } from "@/types";

export default function DealCard({ deal }: { deal: DealData }) {
  const soldPct = deal.totalStock ? (deal.soldStock / deal.totalStock) * 100 : 0;
  const almostGone = soldPct >= 70;
  return (
    <Link href={`/product/${deal.slug}`} className="block overflow-hidden rounded-xl border border-[#eee] bg-white text-srizoni-ink transition hover:-translate-y-0.5 hover:text-srizoni-ink hover:shadow-lg">
      <div className="relative aspect-square bg-srizoni-bg">
        <ProductImage src={deal.image} alt={deal.title} sizes="(min-width:1024px) 16vw, 45vw" className="object-cover" />
        <span className="absolute left-2 top-2"><DiscountBadge percent={deal.discount} /></span>
      </div>
      <div className="space-y-2 p-3">
        <PriceDisplay price={deal.dealPrice} originalPrice={deal.originalPrice} size="sm" />
        <ProgressBar percent={soldPct} label={almostGone ? "Almost gone" : `${deal.soldStock} sold`} />
        <div className="flex items-center justify-between text-[11px] text-srizoni-muted">
          <span>Ends in</span>
          <CountdownTimer endTime={deal.endTime} />
        </div>
      </div>
    </Link>
  );
}
