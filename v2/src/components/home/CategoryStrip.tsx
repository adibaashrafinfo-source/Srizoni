import Link from "next/link";
import CategoryIcon from "@/lib/category-icons";
import type { CategoryData } from "@/types";

export default function CategoryStrip({ categories }: { categories: CategoryData[] }) {
  if (!categories.length) return null;
  return (
    <nav aria-label="Shop by category" className="no-scrollbar flex gap-3 overflow-x-auto rounded-2xl bg-white px-3 py-3 md:justify-center md:gap-5">
      {categories.map((c) => (
        <Link key={c.id} href={`/search?category=${c.slug}`} className="group flex w-[72px] shrink-0 flex-col items-center gap-1.5 text-center md:w-[84px]">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-srizoni-bg text-srizoni-navy transition group-hover:bg-srizoni-orange group-hover:text-white md:h-14 md:w-14"><CategoryIcon name={c.icon} size={24} /></span>
          <span className="line-clamp-2 text-[11px] font-semibold leading-tight text-srizoni-ink md:text-[12px]">{c.name}</span>
        </Link>
      ))}
    </nav>
  );
}
