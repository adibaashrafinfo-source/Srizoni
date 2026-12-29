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
  const activeIndex = tabs.findIndex((tab) => tab.match(path));
  return (
    <nav aria-label="Quick tabs" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-[#e5e5e5] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(17,24,39,0.06)] backdrop-blur md:hidden">
      {/* Sliding orange bar over the active tab (app-style motion). */}
      <span aria-hidden="true" className="pointer-events-none absolute top-0 h-[3px] w-[12%] rounded-b-full bg-srizoni-orange transition-[left,opacity] duration-300 ease-out motion-reduce:transition-none" style={{ left: `${(Math.max(activeIndex, 0) * 20) + 4}%`, opacity: activeIndex < 0 ? 0 : 1 }} />
      {tabs.map(({ href, label, icon: Icon, match }) => {
        const on = match(path);
        return (
          <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`relative flex flex-col items-center gap-0.5 py-1.5 text-[10px] font-semibold transition-transform duration-150 active:scale-90 ${on ? "text-srizoni-orange" : "text-srizoni-muted"} hover:text-srizoni-orange`}>
            <span className={`grid place-items-center rounded-full transition-all duration-300 ease-out motion-reduce:transition-none ${on ? "-translate-y-0.5 scale-110 bg-srizoni-orange/10 px-4 py-1" : "px-2 py-1"}`}>
              <Icon size={20} strokeWidth={on ? 2.4 : 2} />
            </span>
            {t(label)}
            {href === "/cart" && mounted && count > 0 ? <span className="absolute right-[22%] top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-srizoni-orange px-1 text-[9px] font-bold text-white">{count}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
