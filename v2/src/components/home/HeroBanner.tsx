import Image from "next/image";
import Link from "next/link";
import type { HeroSlide } from "@/lib/site-content";
import type { ProductCardData } from "@/types";
import { formatPrice } from "@/lib/utils";

const THEME: Record<HeroSlide["theme"], string> = {
  navy: "from-srizoni-navy to-srizoni-blue",
  orange: "from-srizoni-orange to-srizoni-pink",
  green: "from-srizoni-green to-srizoni-navy",
  pink: "from-srizoni-pink to-srizoni-orange",
};

export type BannerSlide = HeroSlide & { items: ProductCardData[] };

/** Admin-edited banner. Plain CSS scroll-snap: swipes on phones, scrolls with the dots on desktop, no script needed. */
export default function HeroBanner({ slides }: { slides: BannerSlide[] }) {
  return (
    <section aria-roledescription="carousel" aria-label="Promotions" className="relative">
      <div className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl">
        {slides.map((s, i) => (
          <article key={i} id={`hero-${i}`} aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} className={`relative flex min-h-[150px] w-full shrink-0 snap-center flex-col justify-center gap-4 overflow-hidden bg-gradient-to-r px-5 pb-8 pt-6 text-white md:min-h-[260px] md:flex-row md:items-center md:justify-between md:gap-8 md:px-12 ${THEME[s.theme]}`}>
            <div className="relative z-10 max-w-xl md:min-w-0 md:flex-1">
              <h2 className="text-2xl font-extrabold leading-tight md:text-3xl lg:text-4xl">{s.title}</h2>
              {s.subtitle ? <p className="mt-1.5 text-[13px] text-white md:text-base">{s.subtitle}</p> : null}
              <Link href={s.href} className="mt-4 inline-block rounded-full bg-white px-6 py-2 text-[13px] font-bold text-srizoni-navy hover:text-srizoni-orange md:text-sm">{s.cta}</Link>
            </div>
            {s.items.length > 0 ? (
              <ul aria-label={`Featured in ${s.title}`} className="relative z-10 grid shrink-0 grid-cols-3 gap-2 md:flex md:gap-3">
                {s.items.map((p) => (
                  <li key={p.slug} className="min-w-0 md:w-[118px] lg:w-[160px]">
                    <Link href={`/product/${p.slug}`} className="group block rounded-xl bg-white p-1.5 text-center shadow-lg transition-transform hover:-translate-y-1">
                      <span className="relative block aspect-square overflow-hidden rounded-lg">
                        {/* First slide is on screen at load; the rest load as they are scrolled to. */}
                        <Image src={p.image} alt={p.title} fill unoptimized sizes="160px" priority={i === 0} className="object-cover" />
                      </span>
                      <span className="mt-1 block text-[13px] font-extrabold text-srizoni-orange md:text-sm">{formatPrice(p.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : null}
            <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-10 -top-10 h-64 w-64 text-white/10 md:h-96 md:w-96"><circle cx="100" cy="100" r="90" fill="currentColor" /><circle cx="100" cy="100" r="55" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
          </article>
        ))}
      </div>
      {slides.length > 1 ? (
        <nav aria-label="Choose a slide" className="absolute inset-x-0 bottom-0 flex justify-center">
          {slides.map((s, i) => <a key={i} href={`#hero-${i}`} aria-label={`Slide ${i + 1}: ${s.title}`} className="group p-2"><span className="block h-2 w-2 rounded-full bg-white/70 group-hover:bg-white" /></a>)}
        </nav>
      ) : null}
    </section>
  );
}
