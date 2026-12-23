"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Flag, Heart } from "lucide-react";
import { useToast } from "@/store/toastStore";
import { useWishlist } from "@/store/wishlistStore";
import type { ProductCardData } from "@/types";

export default function SaveReport({ product, itemId }: { product: ProductCardData; itemId: string }) {
  const saved = useWishlist((s) => s.items.some((i) => i.id === product.id));
  const toggle = useWishlist((s) => s.toggle);
  const show = useToast((s) => s.show);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const on = mounted && saved;
  return (
    <div className="flex items-center gap-4 text-[13px]">
      <button type="button" aria-pressed={on} onClick={() => show(toggle(product) ? "Saved to wishlist" : "Removed from wishlist")} className="inline-flex items-center gap-1.5 font-semibold text-srizoni-ink hover:text-srizoni-pink"><Heart size={15} fill={on ? "currentColor" : "none"} className={on ? "text-srizoni-pink" : ""} aria-hidden="true" /> {on ? "Saved" : "Save"}</button>
      <span aria-hidden="true" className="h-3.5 w-px bg-[#ccc]" />
      <Link href={`/contact?subject=${encodeURIComponent(`Report item ${itemId}`)}`} className="inline-flex items-center gap-1.5 font-semibold text-srizoni-muted hover:text-srizoni-ink"><Flag size={14} aria-hidden="true" /> Report this item</Link>
    </div>
  );
}
