import Image from "next/image";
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
          <article key={i} id={`hero-${i}`} aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`} className={`relative flex w-full shrink-0 snap-center flex-col overflow-hidden bg-gradient-to-r text-white md:flex-row md:items-center ${s.image ? "md:min-h-[270px] lg:min-h-[320px] xl:min-h-[360px]" : "min-h-[150px] justify-center md:min-h-[210px]"} ${THEME[s.theme]}`}>
            {s.image ? (
              // Phones: picture on top, text below. Wider screens: picture fills the slide, text on its empty left side.
              <div className="relative aspect-[3/2] w-full md:absolute md:inset-0 md:aspect-auto">
                <Image src={s.image} alt="" fill unoptimized sizes="100vw" priority={i === 0} className="object-cover object-[90%_top] md:object-right-top" />
                <div aria-hidden="true" className="absolute inset-0 hidden bg-gradient-to-r from-black/40 via-black/15 to-transparent md:block" />
              </div>
            ) : null}
            <div className={`relative z-10 px-6 pt-5 md:px-12 md:py-6 ${s.image ? "pb-9 md:max-w-[46%] xl:max-w-[520px]" : "max-w-xl py-6"}`}>
              <h2 className="text-2xl font-extrabold leading-tight md:text-3xl md:leading-tight xl:text-[42px] xl:leading-[1.15]">{s.title}</h2>
              {s.subtitle ? <p className="mt-1.5 text-[13px] text-white md:text-base">{s.subtitle}</p> : null}
              <Link href={s.href} className="mt-4 inline-block rounded-full bg-white px-6 py-2 text-[13px] font-bold text-srizoni-navy hover:text-srizoni-orange md:text-sm">{s.cta}</Link>
            </div>
            {s.image ? null : <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-10 -top-10 h-64 w-64 text-white/10 md:h-96 md:w-96"><circle cx="100" cy="100" r="90" fill="currentColor" /><circle cx="100" cy="100" r="55" fill="none" stroke="currentColor" strokeWidth="14" /></svg>}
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
