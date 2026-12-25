"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { Heart, ShoppingCart, Star, User } from "lucide-react";
import { useCart, selectCount } from "@/store/cartStore";
import { useUi } from "@/store/uiStore";
import { useWishlist } from "@/store/wishlistStore";
import SearchBox from "./SearchBox";
import MegaMenu from "./MegaMenu";
import AccountMenu from "./AccountMenu";
import SupportMenu from "./SupportMenu";
import { useT } from "./useT";
import type { CategoryData } from "@/types";

export default function Header({ variant = "full", categories = [] }: { variant?: "full" | "compact"; categories?: CategoryData[] }) {
  const t = useT();
  const wishCount = useWishlist((s) => s.items.length);
  const { data: session } = useSession();
  const openSignIn = useUi((s) => s.openSignIn);
  const count = useCart(selectCount);
  const [mounted, setMounted] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => setMounted(true), []);
  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) {
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const compact = variant === "compact";

  return (
    <header className={`sticky top-0 z-50 ${compact ? "bg-srizoni-navy" : "bg-white shadow-sm"}`}>
      <div ref={box} className="mx-auto flex max-w-page items-center gap-3 px-4 py-2.5 md:gap-5">
        <Link href="/" aria-label="Srizoni home" className="shrink-0">
          <span className={compact ? "block rounded-md bg-white px-2 py-0.5" : "block"}><Image src="/images/logo-480.webp" alt="Srizoni" width={150} height={44} priority className={`w-auto ${compact ? "h-7" : "h-8 sm:h-11"}`} /></span>
        </Link>

        {!compact ? (
          <nav className="hidden items-center gap-5 text-[13px] font-semibold text-srizoni-navy lg:flex" aria-label="Primary">
            <Link href="/search?sort=best-selling"><Star size={13} className="mr-1 inline fill-srizoni-orange text-srizoni-orange" />{t("Best Selling Items")}</Link>
            <Link href="/search?minRating=5"><Star size={13} className="mr-1 inline fill-srizoni-orange text-srizoni-orange" />{t("5 Star Rated")}</Link>
            <MegaMenu categories={categories} />
          </nav>
        ) : null}

        <SearchBox compact={compact} />

        <div className={`flex shrink-0 items-center gap-3 text-[13px] font-semibold md:gap-4 ${compact ? "text-white" : "text-srizoni-navy"}`}>
          {session?.user ? (
            <AccountMenu compact={compact} />
          ) : (
            <>
              <button onClick={openSignIn} className="inline-flex items-center gap-1.5 hover:text-srizoni-orange"><User size={20} /><span className="hidden sm:inline">{t("Sign in")}</span><span className="sr-only sm:hidden">{t("Sign in")}</span></button>
              <span aria-hidden className="-mx-1.5 hidden opacity-50 sm:inline">/</span>
              <Link href="/register" className={`hidden sm:inline ${compact ? "text-white" : ""}`}>{t("Register")}</Link>
            </>
          )}
          {!compact ? <SupportMenu compact={compact} /> : null}
          <Link href="/wishlist" aria-label={t("Wishlist")} className={`relative hidden sm:block ${compact ? "text-white hover:text-white" : "text-srizoni-navy hover:text-srizoni-pink"}`}>
            <Heart size={22} />
            {mounted && wishCount > 0 ? <span className="absolute -right-2 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-srizoni-pink px-1 text-[10px] font-bold text-white ring-2 ring-white">{wishCount}</span> : null}
          </Link>
          <Link href="/cart" aria-label={`Cart, ${mounted ? count : 0} items`} className="relative text-srizoni-orange hover:text-srizoni-orange-dark">
            <ShoppingCart size={24} />
            {mounted && count > 0 ? <span className="absolute -right-2 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-srizoni-orange px-1 text-[10px] font-bold text-white ring-2 ring-white">{count}</span> : null}
          </Link>
        </div>
      </div>
    </header>
  );
}
