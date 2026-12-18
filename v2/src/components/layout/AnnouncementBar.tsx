import Link from "next/link";
import T from "./T";
import { Truck, BadgePercent, Smartphone } from "lucide-react";
import type { SiteContent } from "@/lib/site-content";

export default function AnnouncementBar({ content: c }: { content: SiteContent["announcement"] }) {
  return (
    <div className="bg-srizoni-navy text-[12px] text-white">
      <div className="mx-auto flex max-w-page items-center justify-between gap-4 px-4 py-2">
        <div className="flex items-center gap-5 overflow-x-auto no-scrollbar whitespace-nowrap">
          <span className="inline-flex items-center gap-1.5"><Truck size={14} className="text-srizoni-mint" /><b className="font-semibold text-srizoni-mint"><T k={c.shipBold} /></b> <T k={c.shipRest} /></span>
          <span className="hidden items-center gap-1.5 sm:inline-flex"><BadgePercent size={14} className="text-srizoni-orange" /><b className="font-semibold text-srizoni-orange"><T k={c.adjustBold} /></b> <T k={c.adjustRest} /></span>
          <span className="hidden items-center gap-1.5 md:inline-flex"><Smartphone size={14} /><T k={c.appText} /></span>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Link href="/sell" className="hidden rounded-full border border-white/70 px-3 py-1 font-semibold text-white hover:bg-white/10 hover:text-white sm:inline-block"><T k={c.sellLabel} /></Link>
          <Link href="/sell" className="rounded-full bg-srizoni-orange px-3 py-1 font-semibold text-white hover:bg-srizoni-orange-dark hover:text-white"><T k={c.joinLabel} /></Link>
        </div>
      </div>
    </div>
  );
}
