import Link from "next/link";
import { CATEGORY_TIPS } from "@/lib/category-tips";
import { guideBySlug } from "@/lib/guides";

/** Buying advice under a main category's products. Renders nothing for categories without a text. */
export default function CategoryAdvice({ slug, name }: { slug: string; name: string }) {
  const t = Object.prototype.hasOwnProperty.call(CATEGORY_TIPS, slug) ? CATEGORY_TIPS[slug] : undefined;
  if (!t) return null;
  const guides = t.guides.flatMap((s) => guideBySlug(s) ?? []);
  return (
    <section aria-labelledby="advice-title" className="mt-8 border-t border-[#eee] pt-6">
      <h2 id="advice-title" className="text-[18px] font-extrabold text-srizoni-navy">Before you buy: {name}</h2>
      <p className="mt-2 max-w-[70ch] text-[15px] leading-7 text-srizoni-ink">{t.intro}</p>
      <ul className="mt-3 grid list-disc gap-x-8 gap-y-1.5 pl-5 text-[14px] leading-6 text-srizoni-ink md:grid-cols-2">{t.tips.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="mt-4 text-[14px]">Read more: {guides.map((g, i) => <span key={g.slug}>{i ? " · " : ""}<Link href={`/guides/${g.slug}`} className="font-semibold underline underline-offset-2">{g.title}</Link></span>)}</p>
    </section>
  );
}
