"use client";
import { useEffect, useState } from "react";
import ProductCard from "@/components/product/ProductCard";
import { useT } from "@/components/layout/useT";
import { useRecent } from "@/store/recentStore";
import type { ProductCardData } from "@/types";

/** Records the product being viewed (when `track` is given) and lists the other recently viewed ones. */
export default function RecentlyViewed({ track }: { track?: ProductCardData }) {
  const items = useRecent((s) => s.items);
  const push = useRecent((s) => s.push);
  const [mounted, setMounted] = useState(false);
  const t = useT();
  useEffect(() => setMounted(true), []);
  useEffect(() => { if (track) push(track); }, [track?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const list = items.filter((i) => i.id !== track?.id).slice(0, 6);
  if (!mounted || list.length === 0) return null;
  return (
    <section aria-label={t("Recently viewed")} className="rounded-2xl bg-white p-4 md:p-6">
      <h2 className="mb-3 text-lg font-extrabold text-srizoni-navy">{t("Recently viewed")}</h2>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">{list.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </section>
  );
}
