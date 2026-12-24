"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import ProductGrid from "@/components/product/ProductGrid";
import { useRecent } from "@/store/recentStore";

/** Products this device looked at recently. Kept in the browser only, so it never leaves the device. */
export default function HistoryList() {
  const items = useRecent((s) => s.items);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="h-40" aria-busy="true" />;
  if (items.length === 0) return <div className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-10 text-center text-sm text-dash-muted">Products you look at will show up here. <Link href="/search" className="tap font-semibold">Start browsing</Link></div>;
  return (
    <>
      <p className="text-[13px] text-dash-muted">The last {items.length} products you viewed on this device.</p>
      <ProductGrid products={items} />
    </>
  );
}
