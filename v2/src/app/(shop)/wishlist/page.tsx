"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import ProductCard from "@/components/product/ProductCard";
import { useT } from "@/components/layout/useT";
import { useWishlist } from "@/store/wishlistStore";

export default function WishlistPage() {
  const t = useT();
  const items = useWishlist((s) => s.items);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="h-64" aria-busy />;
  if (items.length === 0) {
    return (
      <div className="rounded-2xl bg-white py-20 text-center">
        <Heart size={48} className="mx-auto text-srizoni-faint" />
        <h1 className="mt-4 text-xl font-extrabold text-srizoni-navy">{t("Your wishlist is empty")}</h1>
        <p className="mt-1 text-sm text-srizoni-muted">{t("Tap the heart on any product to save it here.")}</p>
        <Link href="/" className="mt-5 inline-block rounded-full bg-srizoni-orange px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark hover:text-white">{t("Start shopping")}</Link>
      </div>
    );
  }
  return (
    <div>
      <h1 className="mb-4 text-[22px] font-extrabold text-srizoni-navy">{t("My Wishlist ({n})", { n: items.length })}</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
    </div>
  );
}
