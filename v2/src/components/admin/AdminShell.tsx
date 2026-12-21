"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  ExternalLink, LayoutDashboard, LayoutGrid, LogOut, Menu, MessageSquare, Package, Palette, ShoppingBag, Store, Ticket, Users, Wallet, X, Zap, type LucideIcon,
} from "lucide-react";

export type AdminCounts = { sellers: number; payments: number; messages: number };
type Item = { href: string; label: string; icon: LucideIcon; badge?: keyof AdminCounts };
const GROUPS: { title: string; items: Item[] }[] = [
  { title: "Dashboard", items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }] },
  { title: "Sales", items: [
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag, badge: "payments" },
    { href: "/admin/payouts", label: "Payouts", icon: Wallet },
    { href: "/admin/promos", label: "Promo codes", icon: Ticket },
    { href: "/admin/deals", label: "Flash deals", icon: Zap },
  ] },
  { title: "Catalogue", items: [
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/categories", label: "Categories", icon: LayoutGrid },
  ] },
  { title: "People", items: [
    { href: "/admin/sellers", label: "Sellers", icon: Store, badge: "sellers" },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/messages", label: "Messages", icon: MessageSquare, badge: "messages" },
  ] },
  { title: "Storefront", items: [{ href: "/admin/site", label: "Storefront content", icon: Palette }] },
];
const ALL = GROUPS.flatMap((g) => g.items);

/** The admin area on its own: no shop header, menu or footer. A fixed sidebar on desktop, a slide-in drawer on phones. */
export default function AdminShell({ user, counts, children }: { user: { name: string; email: string }; counts: AdminCounts; children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  // The most specific link that matches wins, so /admin/orders does not also light up Overview.
  const active = ALL.map((i) => i.href).filter((h) => path === h || (h !== "/admin" && path.startsWith(h + "/"))).sort((a, b) => b.length - a.length)[0] ?? "/admin";
  const current = ALL.find((i) => i.href === active)?.label ?? "Admin";

  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); burger.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    firstLink.current?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  const initial = (user.name || user.email || "A").trim()[0]?.toUpperCase() ?? "A";
  return (
    <div className="min-h-screen bg-srizoni-bg lg:pl-[272px]">
      {open ? <div className="fixed inset-0 z-40 bg-srizoni-navy-dark/60 backdrop-blur-sm lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" /> : null}
      <aside
        id="admin-nav"
        aria-label="Admin"
        className={`fixed inset-y-0 left-0 z-50 flex w-[272px] flex-col bg-gradient-to-b from-srizoni-navy to-srizoni-navy-dark text-white shadow-2xl transition-transform duration-200 lg:visible lg:translate-x-0 ${open ? "visible translate-x-0" : "invisible -translate-x-full"}`}
      >
        <div className="flex items-center justify-between gap-2 px-5 pb-3 pt-5">
          <Link href="/admin" className="rounded-xl bg-white px-3 py-1.5 shadow-md" aria-label="Srizoni admin home"><Image src="/logo.webp" alt="Srizoni" width={110} height={36} className="h-8 w-auto" /></Link>
          <button type="button" onClick={() => { setOpen(false); burger.current?.focus(); }} aria-label="Close menu" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20 lg:hidden"><X size={18} /></button>
        </div>
        <p className="px-5 text-[11px] font-bold uppercase tracking-[0.18em] text-srizoni-gold">Admin panel</p>
        <nav className="mt-3 flex-1 space-y-5 overflow-y-auto px-3 pb-4" aria-label="Admin menu">
          {GROUPS.map((g) => (
            <div key={g.title}>
              <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">{g.title}</p>
              <ul className="space-y-0.5">
                {g.items.map((i) => {
                  const on = active === i.href;
                  const n = i.badge ? counts[i.badge] : 0;
                  const Icon = i.icon;
                  return (
                    <li key={i.href}>
                      <Link ref={i.href === "/admin" ? firstLink : undefined} href={i.href} aria-current={on ? "page" : undefined} className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-semibold transition-colors hover:text-white ${on ? "bg-white/15 text-white" : "text-white/80 hover:bg-white/10"}`}>
                        {on ? <span className="absolute left-0 top-2 h-[calc(100%-16px)] w-1 rounded-r-full bg-srizoni-gold" aria-hidden="true" /> : null}
                        <Icon size={18} className={on ? "text-srizoni-gold" : "text-white/70 group-hover:text-srizoni-gold"} aria-hidden="true" />
                        <span className="flex-1">{i.label}</span>
                        {n > 0 ? <span className="min-w-[22px] rounded-full bg-srizoni-pink px-1.5 py-0.5 text-center text-[11px] font-extrabold text-white" aria-label={`${n} waiting`}>{n > 99 ? "99+" : n}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="border-t border-white/15 p-3">
          <div className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-srizoni-gold font-extrabold text-srizoni-ink" aria-hidden="true">{initial}</span>
            <div className="min-w-0 flex-1"><p className="truncate text-[13px] font-bold">{user.name || "Admin"}</p><p className="truncate text-[11px] text-white/80">{user.email}</p></div>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[12px] font-semibold">
            <a href="/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-1.5 rounded-lg bg-white/10 py-2 text-white hover:bg-white/20 hover:text-white"><ExternalLink size={14} aria-hidden="true" /> View shop</a>
            <button type="button" onClick={() => signOut({ callbackUrl: "/" })} className="flex items-center justify-center gap-1.5 rounded-lg bg-white/10 py-2 hover:bg-white/20"><LogOut size={14} aria-hidden="true" /> Sign out</button>
          </div>
        </div>
      </aside>

      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-black/5 bg-white/85 px-4 backdrop-blur md:h-16 md:px-6 lg:px-8">
        <button ref={burger} type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="admin-nav" className="grid h-10 w-10 place-items-center rounded-xl bg-srizoni-bg text-srizoni-navy lg:hidden"><Menu size={20} /></button>
        <div className="min-w-0 flex-1">
          <p className="hidden text-[11px] font-semibold uppercase tracking-widest text-srizoni-muted sm:block">Admin</p>
          <p className="truncate text-[16px] font-extrabold leading-tight text-srizoni-navy md:text-[18px]">{current}</p>
        </div>
        <span className="grid h-9 w-9 place-items-center rounded-full bg-srizoni-navy text-[14px] font-extrabold text-white" aria-hidden="true">{initial}</span>
      </header>
      <main id="main" tabIndex={-1} className="px-4 py-5 outline-none md:px-6 md:py-6 lg:px-8">{children}</main>
    </div>
  );
}
