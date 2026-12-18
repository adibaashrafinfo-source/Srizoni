import T from "@/components/layout/T";
import type { SiteContent } from "@/lib/site-content";

const CHIP = ["text-srizoni-navy", "text-srizoni-pink", "text-srizoni-orange", "text-srizoni-green"];

export default function PayLaterBand({ content: c }: { content: SiteContent["payLater"] }) {
  return (
    <section aria-label="Payment options" className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-srizoni-navy to-srizoni-blue px-5 py-3.5 text-white sm:flex-row sm:gap-5">
      <h2 className="text-base font-extrabold md:text-lg"><T k={c.title} /></h2>
      <div className="flex flex-wrap justify-center gap-2">
        {c.methods.map((m, i) => <span key={m + i} className={`rounded-md bg-white px-4 py-1.5 text-[13px] font-bold ${CHIP[i % CHIP.length]}`}>{m}</span>)}
      </div>
    </section>
  );
}
