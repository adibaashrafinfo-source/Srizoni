import Link from "next/link";
import type { Metadata } from "next";
import ProductGrid from "@/components/product/ProductGrid";
import { listProducts, listTopCategories, type SortKey } from "@/lib/products";

export const metadata: Metadata = { title: "Search" };

const SORTS: [SortKey, string][] = [["featured", "Featured"], ["best-selling", "Best selling"], ["newest", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["rating", "Top rated"]];
const PER = 20;

type SP = { q?: string; category?: string; sort?: string; minRating?: string; page?: string };

export default async function SearchPage({ searchParams }: { searchParams: SP }) {
  const sort = (SORTS.find(([k]) => k === searchParams.sort)?.[0] ?? "featured") as SortKey;
  const page = Math.max(1, Number(searchParams.page) || 1);
  const minRating = Number(searchParams.minRating) || undefined;
  const [{ items, total }, categories] = await Promise.all([
    listProducts({ q: searchParams.q?.slice(0, 100), category: searchParams.category, sort, minRating, skip: (page - 1) * PER, take: PER }),
    listTopCategories(),
  ]);
  const href = (over: Partial<SP>) => {
    const qs = new URLSearchParams();
    const merged = { ...searchParams, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) qs.set(k, String(v));
    return `/search?${qs}`;
  };
  const pages = Math.ceil(total / PER);

  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="h-fit rounded-2xl bg-white p-4">
        <h2 className="mb-2 text-sm font-bold">Categories</h2>
        <ul className="space-y-1 text-[13px]">
          <li><Link href={href({ category: undefined, page: undefined })} className={!searchParams.category ? "font-bold text-srizoni-orange" : ""}>All categories</Link></li>
          {categories.map((c) => <li key={c.id}><Link href={href({ category: c.slug, page: undefined })} className={searchParams.category === c.slug ? "font-bold text-srizoni-orange" : ""}>{c.name}</Link></li>)}
        </ul>
      </aside>
      <section className="rounded-2xl bg-white p-4 md:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-lg font-extrabold text-srizoni-navy">{searchParams.q ? `Results for “${searchParams.q}”` : "All products"} <span className="text-[13px] font-medium text-srizoni-muted">({total})</span></h1>
          <div className="flex flex-wrap gap-1.5 text-[12px]">
            {SORTS.map(([k, label]) => <Link key={k} href={href({ sort: k, page: undefined })} className={`rounded-full border px-3 py-1 font-semibold ${sort === k ? "border-srizoni-navy bg-srizoni-navy text-white hover:text-white" : "border-[#ddd] text-srizoni-ink"}`}>{label}</Link>)}
          </div>
        </div>
        {items.length ? <ProductGrid products={items} /> : <p className="py-16 text-center text-sm text-srizoni-muted">No products found. Try another search.</p>}
        {pages > 1 ? (
          <nav className="mt-6 flex justify-center gap-1.5" aria-label="Pagination">
            {Array.from({ length: pages }, (_, i) => i + 1).slice(0, 15).map((n) => <Link key={n} href={href({ page: String(n) })} aria-current={n === page ? "page" : undefined} className={`grid h-9 w-9 place-items-center rounded-full text-[13px] font-semibold ${n === page ? "bg-srizoni-navy text-white hover:text-white" : "border border-[#ddd]"}`}>{n}</Link>)}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
