import Link from "next/link";
import { Zap, ChevronRight } from "lucide-react";
import DealCard from "@/components/deals/DealCard";
import type { DealData } from "@/types";

export default function LightningDeals({ deals }: { deals: DealData[] }) {
  if (deals.length === 0) return null;
  return (
    <section aria-labelledby="deals-title" className="rounded-2xl bg-white p-4 md:p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 id="deals-title" className="flex items-center gap-1.5 text-[22px] font-extrabold uppercase text-srizoni-orange">
          <Zap size={22} className="fill-srizoni-orange" /> Lightning deals
        </h2>
        <Link href="/search?sort=price-asc" className="inline-flex items-center text-[13px] font-semibold text-srizoni-navy">
          Limited-time offers <ChevronRight size={16} />
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {deals.map((d) => (
          <DealCard key={d.id} deal={d} />
        ))}
      </div>
    </section>
  );
}
