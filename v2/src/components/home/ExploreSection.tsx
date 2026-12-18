"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "@/components/layout/useT";
import CategoryPills from "@/components/category/CategoryPills";
import ProductGrid from "@/components/product/ProductGrid";
import { ProductCardSkeleton } from "@/components/ui/Skeleton";
import type { CategoryData, ProductCardData } from "@/types";

const PAGE = 20;

export default function ExploreSection({ categories, initial, initialTotal }: { categories: CategoryData[]; initial: ProductCardData[]; initialTotal: number }) {
  const t = useT();
  const [active, setActive] = useState<string | null>(null);
  const [items, setItems] = useState(initial);
  const [total, setTotal] = useState(initialTotal);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const page = useRef(1);
  const reqId = useRef(0);

  const load = useCallback(async (category: string | null, nextPage: number, replace: boolean) => {
    const id = ++reqId.current;
    setLoading(true);
    setFailed(false);
    try {
      const qs = new URLSearchParams({ page: String(nextPage), limit: String(PAGE) });
      if (category) qs.set("category", category);
      const res = await fetch(`/api/products?${qs}`);
      if (!res.ok) throw new Error("bad status");
      const data = (await res.json()) as { items: ProductCardData[]; total: number };
      if (id !== reqId.current) return; // a newer request superseded this one
      page.current = nextPage;
      setItems((prev) => (replace ? data.items : [...prev, ...data.items]));
      setTotal(data.total);
    } catch {
      if (id === reqId.current) setFailed(true);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, []);

  const select = (slug: string | null) => {
    if (slug === active) return;
    setActive(slug);
    setItems([]);
    void load(slug, 1, true);
  };

  useEffect(() => {
    page.current = 1;
  }, []);

  const hasMore = items.length < total;

  return (
    <section aria-labelledby="explore-title" className="pt-2">
      <div className="mb-4 text-center">
        <h2 id="explore-title" className="text-[22px] font-extrabold uppercase text-srizoni-navy">{t("Explore your interests")}</h2>
        <p className="mt-1 text-[13px] text-srizoni-muted">{t("Smart Shopping. Better Living.")}</p>
      </div>
      <CategoryPills categories={categories} active={active} onChange={select} />
      <div className="mt-4">
        {items.length === 0 && !loading && !failed ? <p className="py-12 text-center text-sm text-srizoni-muted">{t("No products in this category yet.")}</p> : null}
        <ProductGrid products={items} />
        {loading ? (
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {Array.from({ length: 5 }).map((_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : null}
        {failed ? (
          <p role="alert" className="py-6 text-center text-sm text-[#c0262d]">
            Could not load products. <button className="font-semibold underline" onClick={() => load(active, items.length ? page.current + 1 : 1, items.length === 0)}>Try again</button>
          </p>
        ) : null}
      </div>
      {hasMore && !loading ? (
        <div className="mt-6 text-center">
          <button onClick={() => load(active, page.current + 1, false)} className="inline-flex items-center gap-1.5 rounded-full bg-srizoni-orange px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark">
            {t("See more")} <ChevronDown size={16} />
          </button>
        </div>
      ) : null}
    </section>
  );
}
