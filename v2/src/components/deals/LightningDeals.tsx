import Link from "next/link";
import { Zap, ChevronRight } from "lucide-react";
import DealCard from "@/components/deals/DealCard";
import T from "@/components/layout/T";
import type { DealData } from "@/types";

export default function LightningDeals({ deals }: { deals: DealData[] }) {
  if (deals.length === 0) return null;
  return (
    <section aria-labelledby="deals-title" className="">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <h2 id="deals-title" className="flex items-center gap-1.5 whitespace-nowrap text-[18px] font-extrabold uppercase text-srizoni-orange md:text-[22px]">
          <Zap size={20} className="fill-srizoni-orange" /> <T k="Lightning deals" />
        </h2>
        <Link href="/search?sort=price-asc" className="inline-flex items-center whitespace-nowrap text-[12px] font-semibold text-srizoni-navy md:text-[13px]">
          <T k="Limited-time offers" /> <ChevronRight size={16} />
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
