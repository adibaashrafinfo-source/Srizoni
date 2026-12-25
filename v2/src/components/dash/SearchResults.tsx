import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { SearchX } from "lucide-react";
import { card } from "@/components/dash/ui";

export type Hit = { href: string; title: string; sub?: string; image?: string | null; right?: React.ReactNode };

/** Search results grouped by kind (orders, products, customers), for the dashboard search pages. */
export default function SearchResults({ q, groups }: { q: string; groups: { title: string; more?: string; hits: Hit[] }[] }) {
  const total = groups.reduce((n, g) => n + g.hits.length, 0);
  if (!q) return <p className={`${card} px-6 py-10 text-center text-[14px] text-dash-muted`}>Type at least 2 letters in the search box above.</p>;
  if (!total) return (
    <div className={`${card} px-6 py-12 text-center`}>
      <SearchX aria-hidden="true" className="mx-auto h-10 w-10 text-dash-muted" />
      <p className="mt-2 font-semibold">Nothing found for “{q}”</p>
      <p className="text-[13px] text-dash-muted">Check the spelling, or search by order number, product name, email or mobile.</p>
    </div>
  );
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {groups.filter((g) => g.hits.length).map((g) => (
        <section key={g.title} className={`${card} min-w-0`}>
          <div className="flex items-center justify-between border-b border-dash-line px-5 py-3"><h2 className="text-[15px] font-bold">{g.title} <span className="font-medium text-dash-muted">({g.hits.length})</span></h2>{g.more ? <Link href={g.more} className="tap text-[13px] font-semibold text-dash-accent">See all</Link> : null}</div>
          <ul>
            {g.hits.map((h, i) => (
              <li key={`${h.href}-${i}`} className="border-t border-dash-line first:border-t-0">
                <Link href={h.href} className="flex items-center gap-3 px-5 py-3 text-dash-ink hover:bg-dash-subtle hover:text-dash-ink">
                  {h.image !== undefined ? <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg bg-dash-subtle">{h.image ? <ProductImage src={h.image} alt="" sizes="40px" className="object-cover" /> : null}</span> : null}
                  <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-semibold">{h.title}</span>{h.sub ? <span className="block truncate text-[12px] text-dash-muted">{h.sub}</span> : null}</span>
                  {h.right}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
