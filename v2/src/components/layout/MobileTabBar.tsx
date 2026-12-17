"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Grid2X2, Heart, Home, ShoppingCart, User } from "lucide-react";
import { useCart, selectCount } from "@/store/cartStore";
import { useT } from "./useT";

/** Bottom tab bar on phones (the app-style navigation shoppers expect on mobile). */
export default function MobileTabBar() {
  const path = usePathname();
  const t = useT();
  const count = useCart(selectCount);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const tabs = [
    { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
    { href: "/search", label: "Categories", icon: Grid2X2, match: (p: string) => p.startsWith("/search") },
    { href: "/wishlist", label: "Wishlist", icon: Heart, match: (p: string) => p.startsWith("/wishlist") },
    { href: "/cart", label: "Cart", icon: ShoppingCart, match: (p: string) => p.startsWith("/cart") },
    { href: "/account", label: "My account", icon: User, match: (p: string) => p.startsWith("/account") },
  ];
  return (
    <nav aria-label="Quick tabs" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#e5e5e5] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      {tabs.map(({ href, label, icon: Icon, match }) => {
        const on = match(path);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`relative flex flex-col items-center gap-0.5 py-2 text-[10px] font-semibold ${on ? "text-srizoni-orange" : "text-srizoni-muted"} hover:text-srizoni-orange`}>
            <Icon size={20} />
            {t(label)}
            {href === "/cart" && mounted && count > 0 ? <span className="absolute right-[26%] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-srizoni-orange px-1 text-[9px] font-bold text-white">{count}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
