"use client";
import { Heart } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/store/toastStore";
import { useWishlist } from "@/store/wishlistStore";
import type { ProductCardData } from "@/types";

export default function WishlistButton({ product, className = "" }: { product: ProductCardData; className?: string }) {
  const saved = useWishlist((s) => s.items.some((i) => i.id === product.id));
  const toggle = useWishlist((s) => s.toggle);
  const show = useToast((s) => s.show);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const on = mounted && saved;
  return (
    <button
      type="button"
      aria-pressed={on}
      aria-label={on ? "Remove from wishlist" : "Save to wishlist"}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); show(toggle(product) ? "Saved to wishlist" : "Removed from wishlist"); }}
      className={`grid h-8 w-8 place-items-center rounded-full bg-white/90 text-srizoni-pink shadow hover:bg-white ${className}`}
    >
      <Heart size={16} fill={on ? "currentColor" : "none"} />
    </button>
  );
}
