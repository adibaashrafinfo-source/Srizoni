import Link from "next/link";
import type { HeroSlide } from "@/lib/site-content";

const THEME: Record<HeroSlide["theme"], string> = {
  navy: "from-srizoni-navy to-srizoni-blue",
  orange: "from-srizoni-orange to-srizoni-pink",
  green: "from-srizoni-green to-srizoni-navy",
  pink: "from-srizoni-pink to-srizoni-orange",
};

/** Admin-edited banner. Plain CSS scroll-snap: swipes on phones, scrolls with the dots on desktop, no script needed. */
export default function HeroBanner({ slides }: { slides: HeroSlide[] }) {
  return (
    <section aria-roledescription="carousel" aria-label="Promotions" className="relative">
      <div className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-2xl">
        {slides.map((s, i) => (
          <article key={i} id={`hero-${i}`} aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} className={`relative flex min-h-[150px] w-full shrink-0 snap-center items-center overflow-hidden bg-gradient-to-r px-6 py-6 text-white md:min-h-[210px] md:px-12 ${THEME[s.theme]}`}>
            <div className="relative z-10 max-w-xl">
              <h2 className="text-2xl font-extrabold leading-tight md:text-4xl">{s.title}</h2>
              {s.subtitle ? <p className="mt-1.5 text-[13px] text-white md:text-base">{s.subtitle}</p> : null}
              <Link href={s.href} className="mt-4 inline-block rounded-full bg-white px-6 py-2 text-[13px] font-bold text-srizoni-navy hover:text-srizoni-orange md:text-sm">{s.cta}</Link>
            </div>
            <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-10 -top-10 h-64 w-64 text-white/10 md:h-96 md:w-96"><circle cx="100" cy="100" r="90" fill="currentColor" /><circle cx="100" cy="100" r="55" fill="none" stroke="currentColor" strokeWidth="14" /></svg>
          </article>
        ))}
      </div>
      {slides.length > 1 ? (
        <nav aria-label="Choose a slide" className="absolute inset-x-0 bottom-2 flex justify-center gap-2">
          {slides.map((s, i) => <a key={i} href={`#hero-${i}`} aria-label={`Slide ${i + 1}: ${s.title}`} className="h-2 w-2 rounded-full bg-white/70 hover:bg-white" />)}
        </nav>
      ) : null}
    </section>
  );
}
