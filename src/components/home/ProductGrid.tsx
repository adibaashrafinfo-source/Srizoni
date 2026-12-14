"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toProductCard, type ProductCardData, PRODUCTS_PAGE_SIZE } from "@/lib/products";
import ProductCard from "./ProductCard";
import type { CategoryStripItem } from "./CategoryStrip";

/**
 * "Explore your interests" grid — layout-spec.md section 2.5.
 * 2 columns on mobile, 4–6 on desktop (see globals.css), infinite scroll.
 *
 * Category chips filter the grid. "All" starts from the server-rendered page 1;
 * any other chip fetches its own pages from /api/products?category=&page=.
 * Switching chips discards the in-flight request for the previous chip so a
 * slow response can never overwrite the current selection.
 *
 * Money arrives as a JSON string and is normalised through toProductCard,
 * exactly as the server query is.
 */

/** How far below the fold to start loading the next page. */
const PREFETCH_MARGIN = "400px";
/** Chips shown inline; the rest are reached from the category strip above. */
const MAX_CHIPS = 10;

function uniqueById(list: ProductCardData[]) {
  const seen = new Map<string, ProductCardData>();
  for (const p of list) if (!seen.has(p.id)) seen.set(p.id, p);
  return [...seen.values()];
}

export default function ProductGrid({
  initialProducts,
  categories = [],
}: {
  initialProducts: ProductCardData[];
  categories?: CategoryStripItem[];
}) {
  // null = "All" (the server-rendered first page).
  const [category, setCategory] = useState<string | null>(null);
  const [products, setProducts] = useState(initialProducts);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(initialProducts.length < PRODUCTS_PAGE_SIZE);
  const [error, setError] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const requestId = useRef(0);

  const fetchPage = useCallback(async (cat: string | null, pageNo: number) => {
    const params = new URLSearchParams({ page: String(pageNo) });
    if (cat) params.set("category", cat);
    const res = await fetch(`/api/products?${params.toString()}`);
    if (!res.ok) throw new Error(`Request failed: ${res.status}`);
    const data = await res.json();
    const incoming: ProductCardData[] = (data.products ?? []).map(toProductCard);
    return incoming;
  }, []);

  const loadMore = useCallback(async () => {
    if (loading || done) return;
    const id = requestId.current;
    const next = page + 1;
    setLoading(true);
    setError(null);
    try {
      const incoming = await fetchPage(category, next);
      if (id !== requestId.current) return; // chip changed while loading

      setProducts((prev) => uniqueById([...prev, ...incoming]));
      setPage(next);
      if (incoming.length < PRODUCTS_PAGE_SIZE) setDone(true);
    } catch {
      if (id === requestId.current) setError("Could not load more products.");
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [loading, done, page, category, fetchPage]);

  const selectCategory = useCallback(
    async (cat: string | null) => {
      if (cat === category) return;
      const id = ++requestId.current;
      setCategory(cat);
      setError(null);
      setLoading(true);
      try {
        // "All" page 1 is already on the page, so no request is needed.
        const first = cat === null ? initialProducts : await fetchPage(cat, 1);
        if (id !== requestId.current) return;
        setProducts(uniqueById(first));
        setPage(1);
        setDone(first.length < PRODUCTS_PAGE_SIZE);
      } catch {
        if (id === requestId.current) setError("Could not load products for this category.");
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [category, initialProducts, fetchPage],
  );

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || done) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      // Prefetch distance, not a design value — deliberately not a token.
      { rootMargin: PREFETCH_MARGIN }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [loadMore, done]);

  const chips = categories.slice(0, MAX_CHIPS);

  return (
    <section className="section" id="main-grid" aria-labelledby="main-grid-heading">
      <h2 className="section__title" id="main-grid-heading">
        Explore your interests
      </h2>

      {chips.length > 0 && (
        <div className="explore__chips" role="group" aria-label="Filter products by category">
          <button
            type="button"
            className={`explore__chip${category === null ? " explore__chip--active" : ""}`}
            aria-pressed={category === null}
            onClick={() => selectCategory(null)}
          >
            All
          </button>
          {chips.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`explore__chip${category === c.slug ? " explore__chip--active" : ""}`}
              aria-pressed={category === c.slug}
              onClick={() => selectCategory(c.slug)}
            >
              {c.name}
            </button>
          ))}
        </div>
      )}

      {products.length === 0 && !loading ? (
        <p className="empty-note">
          {category ? "No products in this category yet." : "No products are listed yet. Check back soon."}
        </p>
      ) : (
        <div className="product-grid">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      <div ref={sentinelRef} className="grid__sentinel" aria-hidden="true" />

      <p className="grid__status" role="status" aria-live="polite">
        {loading && "Loading products…"}
        {error && (
          <>
            {error}{" "}
            <button type="button" className="btn btn--text" onClick={loadMore}>
              Retry
            </button>
          </>
        )}
        {done && !loading && products.length > 0 && "You have reached the end."}
      </p>
    </section>
  );
}
