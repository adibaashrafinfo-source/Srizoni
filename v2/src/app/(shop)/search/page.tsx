import Link from "next/link";
import type { Metadata } from "next";
import ProductGrid from "@/components/product/ProductGrid";
import FilterShell from "@/components/product/FilterShell";
import { getCategory, listProducts, listSubcategories, listTopCategories, type SortKey } from "@/lib/products";
import { formatPrice } from "@/lib/utils";

// A category listing is a real landing page (indexed, canonical without sort/page/filters);
// a typed search (?q=) is not indexed, but its links are still followed.
export async function generateMetadata({ searchParams }: { searchParams: Record<string, string | string[] | undefined> }): Promise<Metadata> {
  const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const q = first(searchParams.q);
  const slug = first(searchParams.category);
  const cat = slug ? await getCategory(slug).catch(() => null) : null;
  if (q) return { title: `Search: ${q.slice(0, 60)}`, robots: { index: false, follow: true } };
  if (cat) {
    const description = `Shop ${cat.name} online in Bangladesh at the best price on Srizoni. Verified sellers, bKash, Nagad and cash on delivery.`;
    return { title: `${cat.name} price in Bangladesh`, description, alternates: { canonical: `/search?category=${cat.slug}` }, openGraph: { url: `/search?category=${cat.slug}`, title: `${cat.name} | Srizoni`, description } };
  }
  return { title: "All products", alternates: { canonical: "/search" } };
}

const SORTS: [SortKey, string][] = [["featured", "Featured"], ["best-selling", "Best selling"], ["newest", "Newest"], ["price-asc", "Price: low to high"], ["price-desc", "Price: high to low"], ["rating", "Top rated"]];
const PRICE_BANDS: [string, string | undefined, string | undefined][] = [["Under ৳500", undefined, "500"], ["৳500 – ৳1,000", "500", "1000"], ["৳1,000 – ৳2,500", "1000", "2500"], ["Over ৳2,500", "2500", undefined]];
const RATINGS = [4, 3];
const PER = 20;

type SP = { q?: string; category?: string; seller?: string; sort?: string; minRating?: string; minPrice?: string; maxPrice?: string; page?: string };

const num = (v: string | undefined) => { const n = Number(v); return v && Number.isFinite(n) && n >= 0 ? Math.min(n, 10_000_000) : undefined; };

export default async function SearchPage({ searchParams: raw }: { searchParams: Record<string, string | string[] | undefined> }) {
  // A repeated parameter (?q=a&q=b) arrives as an array; keep the first value so it never reaches the database query as an array.
  const searchParams = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v])) as SP;
  const sort = (SORTS.find(([k]) => k === searchParams.sort)?.[0] ?? "featured") as SortKey;
  const page = Math.max(1, Number(searchParams.page) || 1);
  const minRating = num(searchParams.minRating);
  const minPrice = num(searchParams.minPrice);
  const maxPrice = num(searchParams.maxPrice);
  const [{ items, total }, categories, cat] = await Promise.all([
    listProducts({ q: searchParams.q?.slice(0, 100), category: searchParams.category, seller: typeof searchParams.seller === "string" ? searchParams.seller.slice(0, 200) : undefined, sort, minRating, minPrice, maxPrice, skip: (page - 1) * PER, take: PER }),
    listTopCategories(),
    searchParams.category ? getCategory(searchParams.category) : Promise.resolve(null),
  ]);
  // The top-level category whose sub-categories we list: the selected one, or the parent of a selected sub-category.
  const topSlug = cat ? cat.parentSlug ?? cat.slug : undefined;
  const subs = topSlug ? await listSubcategories(topSlug) : [];

  const href = (over: Partial<Record<keyof SP, string | undefined>>) => {
    const qs = new URLSearchParams();
    const merged = { ...searchParams, ...over };
    for (const [k, v] of Object.entries(merged)) if (v) qs.set(k, String(v));
    const s = qs.toString();
    return s ? `/search?${s}` : "/search";
  };
  const pages = Math.ceil(total / PER);
  const chips: [string, string][] = [];
  if (searchParams.seller) chips.push([`Shop: ${searchParams.seller.replace(/-/g, " ")}`, href({ seller: undefined, page: undefined })]);
  if (searchParams.q) chips.push([`“${searchParams.q}”`, href({ q: undefined, page: undefined })]);
  if (searchParams.category) chips.push([cat?.name ?? searchParams.category.replace(/-/g, " "), href({ category: undefined, page: undefined })]);
  if (minPrice !== undefined || maxPrice !== undefined) chips.push([`${minPrice !== undefined ? formatPrice(minPrice) : "৳0"} – ${maxPrice !== undefined ? formatPrice(maxPrice) : "any"}`, href({ minPrice: undefined, maxPrice: undefined, page: undefined })]);
  if (minRating) chips.push([`${minRating}★ & up`, href({ minRating: undefined, page: undefined })]);
  const filterCount = chips.length - (searchParams.q ? 1 : 0);
  const on = "font-bold text-srizoni-orange";
  const h2 = "mb-2 mt-4 text-sm font-bold first:mt-0";

  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-6">
      <div className="order-1 lg:order-none lg:row-span-2">
        <FilterShell activeCount={filterCount}>
          <h2 className={h2}>Categories</h2>
          <ul className="space-y-1.5 text-[13px]">
            <li><Link href={href({ category: undefined, page: undefined })} className={!searchParams.category ? on : ""}>All categories</Link></li>
            {categories.map((c) => (
              <li key={c.id}>
                <Link href={href({ category: c.slug, page: undefined })} className={searchParams.category === c.slug ? on : ""}>{c.name}</Link>
                {topSlug === c.slug && subs.length ? (
                  <ul className="mt-1 space-y-1 border-l border-[#e5e7eb] pl-3 text-[12px]">{subs.map((s) => <li key={s.id}><Link href={href({ category: s.slug, page: undefined })} className={searchParams.category === s.slug ? on : ""}>{s.name}</Link></li>)}</ul>
                ) : null}
              </li>
            ))}
          </ul>
          <h2 className={h2}>Price</h2>
          <ul className="space-y-1.5 text-[13px]">
            {PRICE_BANDS.map(([label, lo, hi]) => {
              const active = String(minPrice ?? "") === (lo ?? "") && String(maxPrice ?? "") === (hi ?? "");
              return <li key={label}><Link href={href({ minPrice: lo, maxPrice: hi, page: undefined })} className={active ? on : ""}>{label}</Link></li>;
            })}
          </ul>
          <form action="/search" className="mt-2 flex items-center gap-1.5 text-[12px]">
            {Object.entries(searchParams).filter(([k, v]) => v && !["minPrice", "maxPrice", "page"].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={String(v)} />)}
            <input name="minPrice" inputMode="numeric" defaultValue={minPrice ?? ""} placeholder="Min" aria-label="Minimum price" className="w-16 rounded-lg border border-[#ddd] px-2 py-1.5" />
            <span aria-hidden="true">–</span>
            <input name="maxPrice" inputMode="numeric" defaultValue={maxPrice ?? ""} placeholder="Max" aria-label="Maximum price" className="w-16 rounded-lg border border-[#ddd] px-2 py-1.5" />
            <button className="rounded-full bg-srizoni-navy px-3 py-1.5 font-bold text-white">Go</button>
          </form>
          <h2 className={h2}>Customer rating</h2>
          <ul className="space-y-1.5 text-[13px]">
            {RATINGS.map((r) => <li key={r}><Link href={href({ minRating: String(r), page: undefined })} className={minRating === r ? on : ""}>{r}★ &amp; up</Link></li>)}
            {minRating ? <li><Link href={href({ minRating: undefined, page: undefined })} className="text-srizoni-muted">Any rating</Link></li> : null}
          </ul>
        </FilterShell>
      </div>
      <section className="order-2 min-w-0 rounded-2xl bg-white p-4 md:p-6 lg:order-none">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-extrabold text-srizoni-navy">{cat ? cat.name : searchParams.q ? `Results for “${searchParams.q}”` : "All products"} <span className="text-[13px] font-medium text-srizoni-muted">({total} items)</span></h1>
        </div>
        <div className="sticky top-0 z-20 -mx-4 mb-3 flex items-center gap-2 overflow-x-auto bg-white px-4 py-2 md:-mx-6 md:px-6" role="group" aria-label="Sort products">
          {SORTS.map(([k, label]) => <Link key={k} href={href({ sort: k === "featured" ? undefined : k, page: undefined })} aria-current={sort === k ? "true" : undefined} className={`shrink-0 rounded-full border px-3 py-1.5 text-[12px] font-semibold ${sort === k ? "border-srizoni-navy bg-srizoni-navy text-white hover:text-white" : "border-[#ddd] text-srizoni-ink"}`}>{label}</Link>)}
        </div>
        {chips.length ? (
          <div className="mb-3 flex flex-wrap items-center gap-2 text-[12px]" aria-label="Active filters">
            {chips.map(([label, remove]) => <Link key={label} href={remove} aria-label={`Remove filter ${label}`} className="inline-flex items-center gap-1 rounded-full bg-srizoni-bg px-3 py-1 font-semibold text-srizoni-ink">{label} <span aria-hidden="true">✕</span></Link>)}
            <Link href="/search" className="font-semibold text-srizoni-orange underline">Clear all</Link>
          </div>
        ) : null}
        {items.length ? <ProductGrid products={items} /> : (
          <div className="py-14 text-center">
            <p className="text-sm font-semibold text-srizoni-ink">No products match{searchParams.q ? ` “${searchParams.q}”` : " these filters"}.</p>
            <p className="mt-1 text-[13px] text-srizoni-muted">Check the spelling, remove a filter or browse a category.</p>
            <Link href="/search" className="mt-4 inline-block rounded-full bg-srizoni-orange px-6 py-2 text-[13px] font-bold text-white hover:text-white">Browse all products</Link>
          </div>
        )}
        {pages > 1 ? (
          <nav className="mt-6 flex flex-wrap justify-center gap-1.5" aria-label="Pagination">
            {page > 1 ? <Link href={href({ page: String(page - 1) })} className="grid h-9 place-items-center rounded-full border border-[#ddd] px-3 text-[13px] font-semibold">Previous</Link> : null}
            {Array.from({ length: pages }, (_, i) => i + 1).slice(0, 15).map((n) => <Link key={n} href={href({ page: String(n) })} aria-current={n === page ? "page" : undefined} className={`grid h-9 w-9 place-items-center rounded-full text-[13px] font-semibold ${n === page ? "bg-srizoni-navy text-white hover:text-white" : "border border-[#ddd]"}`}>{n}</Link>)}
            {page < pages ? <Link href={href({ page: String(page + 1) })} className="grid h-9 place-items-center rounded-full border border-[#ddd] px-3 text-[13px] font-semibold">Next</Link> : null}
          </nav>
        ) : null}
      </section>
    </div>
  );
}
