"use client";
import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { btn } from "@/components/dash/ui";
import { signOut } from "next-auth/react";
import {
  Warehouse, Bell, Monitor, Moon, Sun, ChevronsLeft, ChevronsRight, Plus, Search, BarChart3, CircleHelp, ExternalLink, Heart, History, LayoutDashboard, LayoutGrid, LogOut, MapPin, Menu, MessageSquare, Package, PackagePlus, Palette, RotateCcw, ShieldCheck, ShoppingBag, ShoppingCart, Star, Store, Ticket, Truck, Undo2, User, Users, Wallet, X, Zap, type LucideIcon, Boxes, Send } from "lucide-react";

export type Variant = "admin" | "seller" | "hub" | "customer";
export type Counts = Record<string, number>;
type Item = { href: string; label: string; icon: LucideIcon; badge?: string };
type Group = { title: string; items: Item[] };

const ADMIN: Group[] = [
  { title: "Dashboard", items: [{ href: "/admin", label: "Overview", icon: LayoutDashboard }] },
  { title: "Sales", items: [
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag, badge: "payments" },
    { href: "/admin/delivery", label: "Delivery", icon: Truck, badge: "parcels" },
    { href: "/admin/hubs", label: "Hubs", icon: Warehouse },
    { href: "/admin/hub-stock", label: "Hub stock", icon: Boxes },
    { href: "/admin/returns", label: "Returns", icon: Undo2, badge: "returns" },
    { href: "/admin/payouts", label: "Payouts", icon: Wallet },
    { href: "/admin/promos", label: "Promo codes", icon: Ticket },
    { href: "/admin/deals", label: "Flash deals", icon: Zap },
  ] },
  { title: "Catalogue", items: [
    { href: "/admin/products", label: "Products", icon: Package },
    { href: "/admin/products/new", label: "Add product", icon: PackagePlus },
    { href: "/admin/categories", label: "Categories", icon: LayoutGrid },
  ] },
  { title: "People", items: [
    { href: "/admin/sellers", label: "Sellers", icon: Store, badge: "sellers" },
    { href: "/admin/users", label: "Users", icon: Users },
    { href: "/admin/messages", label: "Messages", icon: MessageSquare, badge: "messages" },
  ] },
  { title: "Storefront", items: [{ href: "/admin/site", label: "Storefront content", icon: Palette }, { href: "/admin/integrations", label: "Courier & SMS", icon: Send }] },
];
const SELLER: Group[] = [
  { title: "Dashboard", items: [{ href: "/seller", label: "Overview", icon: LayoutDashboard }, { href: "/seller/analytics", label: "Analytics", icon: BarChart3 }] },
  { title: "Sales", items: [
    { href: "/seller/orders", label: "Orders", icon: ShoppingBag, badge: "toShip" },
    { href: "/seller/delivery", label: "Delivery", icon: Truck, badge: "parcels" },
    { href: "/seller/hub-stock", label: "Stock at hubs", icon: Boxes },
    { href: "/seller/returns", label: "Returns", icon: Undo2, badge: "returns" },
    { href: "/seller/payouts", label: "Payouts", icon: Wallet },
  ] },
  { title: "Catalogue", items: [{ href: "/seller/products", label: "Products", icon: Package }, { href: "/seller/products/new", label: "Add product", icon: PackagePlus }] },
];
const HUB: Group[] = [
  { title: "Hub desk", items: [{ href: "/hub", label: "Parcels", icon: Package, badge: "parcels" }, { href: "/hub/stock", label: "Stock", icon: Boxes }] },
];
const CUSTOMER: Group[] = [
  { title: "My account", items: [{ href: "/account", label: "Overview", icon: LayoutDashboard }] },
  { title: "Orders", items: [
    { href: "/account/orders", label: "Your orders", icon: ShoppingBag, badge: "orders" },
    { href: "/account/returns", label: "Returns & refunds", icon: RotateCcw, badge: "returns" },
    { href: "/account/reviews", label: "Your reviews", icon: Star },
  ] },
  { title: "Saved", items: [{ href: "/account/wishlist", label: "Wishlist", icon: Heart }, { href: "/account/addresses", label: "Saved addresses", icon: MapPin }, { href: "/account/history", label: "Browsing history", icon: History }, { href: "/account/coupons", label: "Coupons & offers", icon: Ticket }] },
  { title: "Help", items: [{ href: "/account/support", label: "Help & support", icon: CircleHelp }] },
  { title: "Settings", items: [{ href: "/account/profile", label: "Profile & security", icon: User }] },
];
const GROUPS: Record<Variant, Group[]> = { admin: ADMIN, seller: SELLER, hub: HUB, customer: CUSTOMER };
const META: Record<Variant, { name: string; home: string; tag: string; menu: string }> = {
  admin: { name: "Admin", home: "/admin", tag: "Admin panel", menu: "Admin menu" },
  seller: { name: "Seller", home: "/seller", tag: "Seller centre", menu: "Seller menu" },
  hub: { name: "Hub", home: "/hub", tag: "Hub desk", menu: "Hub menu" },
  customer: { name: "My account", home: "/account", tag: "My account", menu: "Account menu" },
};

type Alert = { key: string; text: (n: number) => string; href: string };
const ALERTS: Record<Variant, Alert[]> = {
  admin: [
    { key: "payments", text: (n) => `${n} bKash/Nagad payment${n === 1 ? "" : "s"} to verify`, href: "/admin/orders?status=payment" },
    { key: "sellers", text: (n) => `${n} seller${n === 1 ? "" : "s"} waiting for approval`, href: "/admin/sellers" },
    { key: "returns", text: (n) => `${n} return${n === 1 ? "" : "s"} to decide or refund`, href: "/admin/returns" },
    { key: "messages", text: (n) => `${n} unread message${n === 1 ? "" : "s"}`, href: "/admin/messages" },
    { key: "parcels", text: (n) => `${n} parcel${n === 1 ? "" : "s"} at or on the way to a hub`, href: "/admin/delivery?view=at_hub" },
  ],
  seller: [
    { key: "toShip", text: (n) => `${n} order${n === 1 ? "" : "s"} to pack and ship`, href: "/seller/orders" },
    { key: "returns", text: (n) => `${n} return request${n === 1 ? "" : "s"}`, href: "/seller/returns" },
    { key: "parcels", text: (n) => `${n} parcel${n === 1 ? "" : "s"} to send`, href: "/seller/delivery" },
  ],
  hub: [
    { key: "incoming", text: (n) => `${n} parcel${n === 1 ? "" : "s"} on the way here`, href: "/hub?view=incoming" },
    { key: "parcels", text: (n) => `${n} parcel${n === 1 ? "" : "s"} waiting here`, href: "/hub" },
  ],
  customer: [
    { key: "orders", text: (n) => `${n} order${n === 1 ? "" : "s"} on the way`, href: "/account/orders" },
    { key: "returns", text: (n) => `${n} return${n === 1 ? "" : "s"} in progress`, href: "/account/returns" },
  ],
};
const CREATE: Record<Variant, { href: string; label: string }[]> = {
  admin: [{ href: "/admin/products/new", label: "Add product" }, { href: "/admin/promos", label: "Promo code" }, { href: "/admin/deals", label: "Flash deal" }],
  seller: [{ href: "/seller/products/new", label: "Add product" }],
  hub: [],
  customer: [],
};
const SEARCH: Record<Variant, { action: string; placeholder: string }> = {
  admin: { action: "/admin/search", placeholder: "Search orders, products, customers" },
  seller: { action: "/seller/search", placeholder: "Search your orders and products" },
  hub: { action: "/hub", placeholder: "Order or tracking number" },
  customer: { action: "/search", placeholder: "Search the shop" },
};

// Phone bottom tabs (app-style): the most-used pages one tap away, plus "Menu" for the full drawer.
const TABS: Record<Variant, Item[]> = {
  admin: [
    { href: "/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Orders", icon: ShoppingBag, badge: "payments" },
    { href: "/admin/sellers", label: "Sellers", icon: Store, badge: "sellers" },
    { href: "/admin/products", label: "Products", icon: Package },
  ],
  seller: [
    { href: "/seller", label: "Overview", icon: LayoutDashboard },
    { href: "/seller/orders", label: "Orders", icon: ShoppingBag, badge: "toShip" },
    { href: "/seller/products", label: "Products", icon: Package },
    { href: "/seller/products/new", label: "Add", icon: PackagePlus },
  ],
  hub: [
    { href: "/hub", label: "Parcels", icon: Package, badge: "parcels" },
    { href: "/hub/stock", label: "Stock", icon: Boxes },
  ],
  customer: [
    { href: "/", label: "Shop", icon: ShoppingCart },
    { href: "/account/orders", label: "Orders", icon: ShoppingBag, badge: "orders" },
    { href: "/account/wishlist", label: "Wishlist", icon: Heart },
    { href: "/account", label: "Account", icon: User },
  ],
};

/** Closes a small popover on Escape or a click outside it. */
function usePopover() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); (box.current?.querySelector("button") as HTMLButtonElement | null)?.focus(); } };
    document.addEventListener("mousedown", down); document.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); document.removeEventListener("keydown", key); };
  }, [open]);
  return { open, setOpen, box };
}

/**
 * A dashboard on its own: no shop header, menu or footer. Light sidebar (can shrink to icons on desktop) and a sticky
 * top bar with search, alerts and quick create; on phones the sidebar is a slide-in drawer. Admin, seller and account
 * areas share it; each role has its own accent colour (data-role on .dash, tokens in globals.css).
 */
export default function DashboardShell({ variant, user, counts, shopName, children }: { variant: Variant; user: { name: string; email: string }; counts: Counts; shopName?: string; children: React.ReactNode }) {
  const path = usePathname();
  const meta = META[variant];
  const groups = GROUPS[variant];
  const all = groups.flatMap((g) => g.items);
  const [open, setOpen] = useState(false);
  const [mini, setMini] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark" | "system">("light");
  const [dark, setDark] = useState(false);
  const [findOpen, setFindOpen] = useState(false);
  const burger = useRef<HTMLButtonElement>(null);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const findDesk = useRef<HTMLInputElement>(null);
  const findMob = useRef<HTMLInputElement>(null);
  const bell = usePopover();
  const create = usePopover();
  // The most specific link that matches wins, so /seller/products/new does not also light up Products.
  const active = all.map((i) => i.href).filter((h) => path === h || (h !== meta.home && path.startsWith(h + "/"))).sort((a, b) => b.length - a.length)[0] ?? meta.home;
  const current = all.find((i) => i.href === active)?.label ?? meta.name;
  const tabIndex = TABS[variant].findIndex((tab) => tab.href !== "/" && tab.href === active);
  const alerts = ALERTS[variant].map((a) => ({ ...a, n: counts[a.key] ?? 0 })).filter((a) => a.n > 0);
  const alertTotal = alerts.reduce((n, a) => n + a.n, 0);

  useEffect(() => {
    try {
      setMini(localStorage.getItem("srz_dash_mini") === "1");
      const t = localStorage.getItem("srz_dash_theme");
      if (t === "dark" || t === "system") setTheme(t);
    } catch { /* storage off */ }
  }, []);
  // "System" follows the device setting and changes with it.
  useEffect(() => {
    if (theme !== "system") { setDark(theme === "dark"); return; }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setDark(mq.matches);
    on(); mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, [theme]);
  function pickTheme(t: "light" | "dark" | "system") { setTheme(t); try { localStorage.setItem("srz_dash_theme", t); } catch { /* storage off */ } }
  useEffect(() => { setOpen(false); setFindOpen(false); }, [path]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.matchMedia("(min-width: 768px)").matches) findDesk.current?.focus();
        else { setFindOpen(true); requestAnimationFrame(() => findMob.current?.focus()); }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); burger.current?.focus(); } };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    firstLink.current?.focus();
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);
  function toggleMini() { setMini((m) => { try { localStorage.setItem("srz_dash_mini", m ? "0" : "1"); } catch { /* storage off */ } return !m; }); }

  const initial = (user.name || user.email || "A").trim()[0]?.toUpperCase() ?? "A";
  const heading = (variant === "seller" || variant === "hub") && shopName ? shopName : meta.tag;
  const wide = mini ? "lg:w-[84px]" : "lg:w-[264px]";
  const hide = mini ? "lg:sr-only" : "";
  const search = SEARCH[variant];
  const iconBtn = "relative grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-dash-line bg-dash-surface text-dash-ink hover:bg-dash-subtle";
  return (
    <div data-role={variant} data-theme={dark ? "dark" : "light"} className={`dash min-h-screen bg-dash-canvas text-dash-ink ${mini ? "lg:pl-[84px]" : "lg:pl-[264px]"}`}>
      {open ? <div className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" /> : null}
      <aside
        id="dash-nav"
        aria-label={meta.name}
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] flex-col border-r border-dash-line bg-dash-surface transition-[transform,width] duration-200 lg:visible lg:translate-x-0 ${wide} ${open ? "visible translate-x-0 shadow-dash-xl" : "invisible -translate-x-full"}`}
      >
        <div className={`flex items-center gap-2 px-5 pb-2 pt-5 ${mini ? "lg:justify-center lg:px-3" : "justify-between"}`}>
          <Link href={meta.home} aria-label={`Srizoni ${meta.name} home`} className="shrink-0"><Image src="/images/logo-480.webp" alt="Srizoni" width={110} height={36} className={`h-8 w-auto ${mini ? "lg:h-6" : ""}`} /></Link>
          <button type="button" onClick={() => { setOpen(false); burger.current?.focus(); }} aria-label="Close menu" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-dash-subtle lg:hidden"><X size={18} /></button>
        </div>
        <div className={`mx-4 mt-2 flex items-center gap-2 rounded-xl bg-dash-accent-soft px-3 py-2 ${mini ? "lg:mx-3 lg:justify-center lg:px-0" : ""}`} title={heading}>
          <span className="h-2 w-2 shrink-0 rounded-full bg-dash-accent" aria-hidden="true" />
          <p className={`truncate text-[13px] font-bold text-dash-accent ${hide}`}>{heading}</p>
        </div>
        <nav className={`mt-3 flex-1 space-y-4 overflow-y-auto px-3 pb-4 ${mini ? "lg:px-2" : ""}`} aria-label={meta.menu}>
          {groups.map((g) => (
            <div key={g.title}>
              <p className={`mb-1 px-3 text-[12px] font-semibold text-dash-muted ${mini ? "lg:sr-only" : ""}`}>{g.title}</p>
              <ul className="space-y-0.5">
                {g.items.map((i) => {
                  const on = active === i.href;
                  const n = i.badge ? counts[i.badge] ?? 0 : 0;
                  const Icon = i.icon;
                  return (
                    <li key={i.href}>
                      <Link ref={i.href === meta.home ? firstLink : undefined} href={i.href} title={mini ? i.label : undefined} aria-current={on ? "page" : undefined} className={`group relative flex h-11 items-center gap-3 rounded-xl px-3 text-[14px] transition-colors lg:h-10 ${mini ? "lg:justify-center lg:px-0" : ""} ${on ? "bg-dash-accent-soft font-bold text-dash-accent hover:text-dash-accent" : "font-medium text-dash-ink/85 hover:bg-dash-subtle hover:text-dash-ink"}`}>
                        <Icon size={18} className={on ? "text-dash-accent" : "text-dash-muted group-hover:text-dash-ink"} aria-hidden="true" />
                        <span className={`flex-1 truncate ${hide}`}>{i.label}</span>
                        {n > 0 ? <span className={`min-w-[22px] rounded-full bg-dash-cta px-1.5 py-0.5 text-center text-[11px] font-extrabold text-dash-on-fill ${mini ? "lg:absolute lg:right-1.5 lg:top-1 lg:min-w-[18px] lg:px-1 lg:text-[10px]" : ""}`} aria-label={`${n} waiting`}>{n > 99 ? "99+" : n}</span> : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className={`border-t border-dash-line p-3 ${mini ? "lg:px-2" : ""}`}>
          <div className={`flex items-center gap-3 rounded-xl p-2 ${mini ? "lg:justify-center" : ""}`} title={mini ? `${user.name} · ${user.email}` : undefined}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-dash-accent-soft font-extrabold text-dash-accent" aria-hidden="true">{initial}</span>
            <div className={`min-w-0 flex-1 ${hide}`}><p className="truncate text-[13px] font-bold">{user.name || meta.name}</p><p className="truncate text-[12px] text-dash-muted">{user.email}</p></div>
          </div>
          <div className={`mt-2 grid gap-2 text-[13px] font-semibold ${mini ? "lg:grid-cols-1" : "grid-cols-2"}`}>
            <a href="/" title={variant === "admin" ? "View shop" : "Back to shop"} {...(variant === "admin" ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-dash-line text-dash-ink hover:bg-dash-subtle hover:text-dash-ink">{variant === "admin" ? <ExternalLink size={15} aria-hidden="true" /> : <Store size={15} aria-hidden="true" />}<span className={hide}>{variant === "admin" ? "View shop" : "Back to shop"}</span></a>
            <button type="button" title="Sign out" onClick={() => signOut({ callbackUrl: "/" })} className="flex h-10 items-center justify-center gap-1.5 rounded-xl border border-dash-line hover:bg-dash-subtle"><LogOut size={15} aria-hidden="true" /><span className={hide}>Sign out</span></button>
          </div>
          <div role="radiogroup" aria-label="Theme" className={`mt-2 flex rounded-xl border border-dash-line p-1 ${mini ? "lg:flex-col" : ""}`}>
            {([["light", Sun, "Light"], ["dark", Moon, "Dark"], ["system", Monitor, "System"]] as const).map(([k, Icon, label]) => (
              <button key={k} type="button" role="radio" aria-checked={theme === k} title={label} onClick={() => pickTheme(k)} className={`flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg text-[12px] font-semibold ${theme === k ? "bg-dash-accent-soft text-dash-accent" : "text-dash-muted hover:bg-dash-subtle hover:text-dash-ink"}`}><Icon size={14} aria-hidden="true" /><span className={hide}>{label}</span></button>
            ))}
          </div>
          <button type="button" onClick={toggleMini} aria-label={mini ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={mini} className="mt-2 hidden h-9 w-full items-center justify-center gap-1.5 rounded-xl text-[12px] font-semibold text-dash-muted hover:bg-dash-subtle hover:text-dash-ink lg:flex">
            {mini ? <ChevronsRight size={16} aria-hidden="true" /> : <><ChevronsLeft size={16} aria-hidden="true" />Collapse</>}
          </button>
        </div>
      </aside>

      <header className="sticky top-0 z-30 border-b border-dash-line bg-dash-surface/90 backdrop-blur">
        <div className="flex h-16 items-center gap-2 px-4 md:gap-3 md:px-6 lg:px-8">
          <button ref={burger} type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="dash-nav" className={`${iconBtn} lg:hidden`}><Menu size={20} /></button>
          <p className="min-w-0 truncate text-[14px] text-dash-muted max-md:flex-1"><span className="hidden sm:inline">{meta.name} <span aria-hidden="true">›</span> </span><span className="font-bold text-dash-ink">{current}</span></p>
          <form action={search.action} role="search" className="relative ml-auto hidden w-full max-w-[420px] md:block">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-dash-muted" />
            <input ref={findDesk} name="q" aria-label={search.placeholder} placeholder={search.placeholder} className="h-10 w-full rounded-xl border border-dash-line bg-dash-canvas pl-9 pr-16 text-[14px] outline-none placeholder:text-dash-muted focus:border-dash-accent focus:bg-dash-surface" />
            <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-dash-line bg-dash-surface px-1.5 py-0.5 text-[11px] font-semibold text-dash-muted">Ctrl K</kbd>
          </form>
          <button type="button" onClick={() => { setFindOpen((v) => !v); requestAnimationFrame(() => findMob.current?.focus()); }} aria-label="Search" aria-expanded={findOpen} className={`${iconBtn} ml-auto md:hidden`}><Search size={18} /></button>

          <div ref={bell.box} className="relative">
            <button type="button" onClick={() => bell.setOpen((v) => !v)} aria-label={alertTotal ? `Notifications, ${alertTotal} waiting` : "Notifications"} aria-expanded={bell.open} aria-haspopup="true" className={iconBtn}>
              <Bell size={18} aria-hidden="true" />
              {alertTotal ? <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full border-2 border-dash-surface bg-dash-cta" aria-hidden="true" /> : null}
            </button>
            {bell.open ? (
              <div className="dash-pop absolute right-0 top-12 z-40 w-[300px] max-w-[calc(100vw-2rem)] rounded-2xl border border-dash-line bg-dash-surface p-2 shadow-dash-lg">
                <p className="px-3 pb-1 pt-2 text-[13px] font-bold">Needs your attention</p>
                {alerts.length ? (
                  <ul>{alerts.map((a) => <li key={a.key}><Link href={a.href} onClick={() => bell.setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] text-dash-ink hover:bg-dash-subtle hover:text-dash-ink"><span aria-hidden="true" className="grid h-7 min-w-[28px] place-items-center rounded-lg bg-dash-warning-soft px-1 text-[12px] font-extrabold text-dash-warning">{a.n}</span>{a.text(a.n)}</Link></li>)}</ul>
                ) : <p className="px-3 py-4 text-[13px] text-dash-muted">You&apos;re all caught up.</p>}
              </div>
            ) : null}
          </div>

          {CREATE[variant].length ? (
            <div ref={create.box} className="relative">
              <button type="button" onClick={() => create.setOpen((v) => !v)} aria-expanded={create.open} aria-haspopup="true" className={`${btn("primary", "sm")} max-sm:w-11 max-sm:px-0`}><Plus size={17} aria-hidden="true" /><span className="max-sm:sr-only">New</span></button>
              {create.open ? (
                <ul className="dash-pop absolute right-0 top-12 z-40 w-52 rounded-2xl border border-dash-line bg-dash-surface p-1.5 shadow-dash-lg">
                  {CREATE[variant].map((c) => <li key={c.href}><Link href={c.href} onClick={() => create.setOpen(false)} className="flex h-10 items-center rounded-xl px-3 text-[14px] font-medium text-dash-ink hover:bg-dash-subtle hover:text-dash-ink">{c.label}</Link></li>)}
                </ul>
              ) : null}
            </div>
          ) : null}
          {variant === "customer" ? <Link href="/cart" aria-label="Cart" className={iconBtn}><ShoppingCart size={18} aria-hidden="true" /></Link> : null}
          <span className="hidden h-10 w-10 shrink-0 place-items-center rounded-full bg-dash-accent-soft text-[14px] font-extrabold text-dash-accent sm:grid" aria-hidden="true">{initial}</span>
        </div>
        {findOpen ? (
          <form action={search.action} role="search" className="relative border-t border-dash-line px-4 py-2 md:hidden">
            <Search size={16} aria-hidden="true" className="pointer-events-none absolute left-7 top-1/2 -translate-y-1/2 text-dash-muted" />
            <input ref={findMob} name="q" aria-label={search.placeholder} placeholder={search.placeholder} className="h-11 w-full rounded-xl border border-dash-line bg-dash-canvas pl-9 pr-3 text-[16px] outline-none focus:border-dash-accent" />
          </form>
        ) : null}
      </header>
      <main id="main" tabIndex={-1} className="min-w-0 px-4 pb-24 pt-5 outline-none md:px-6 md:py-6 lg:px-8">{children}</main>
      <nav aria-label={`${meta.name} quick tabs`} style={{ gridTemplateColumns: `repeat(${TABS[variant].length + 1}, minmax(0, 1fr))` }} className="fixed inset-x-0 bottom-0 z-30 grid border-t border-dash-line bg-dash-surface pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_rgba(17,24,39,0.06)] md:hidden">
        {/* Sliding accent bar over the active tab (app-style motion). */}
        <span aria-hidden="true" className="pointer-events-none absolute top-0 h-[3px] rounded-b-full bg-dash-accent transition-[left,opacity] duration-300 ease-out motion-reduce:transition-none" style={{ left: `${(Math.max(tabIndex, 0) + 0.2) * (100 / (TABS[variant].length + 1))}%`, width: `${60 / (TABS[variant].length + 1)}%`, opacity: tabIndex < 0 ? 0 : 1 }} />
        {TABS[variant].map(({ href, label, icon: Icon, badge }) => {
          const on = href === "/" ? false : href === active;
          const n = badge ? counts[badge] ?? 0 : 0;
          return (
            <Link key={href} href={href} aria-current={on ? "page" : undefined} className={`relative flex flex-col items-center gap-0.5 py-1.5 text-[10px] font-semibold transition-transform duration-150 active:scale-90 ${on ? "text-dash-accent hover:text-dash-accent" : "text-dash-muted hover:text-dash-ink"}`}>
              <span className={`grid place-items-center rounded-full transition-all duration-300 ease-out motion-reduce:transition-none ${on ? "-translate-y-0.5 scale-110 bg-dash-accent-soft px-4 py-1" : "px-2 py-1"}`}>
                <Icon size={20} strokeWidth={on ? 2.4 : 2} />
              </span>
              {label}
              {n > 0 ? <span className="absolute right-[22%] top-1 grid h-4 min-w-4 place-items-center rounded-full bg-dash-cta px-1 text-[9px] font-bold text-dash-on-fill" aria-label={`${n} waiting`}>{n > 99 ? "99+" : n}</span> : null}
            </Link>
          );
        })}
        <button type="button" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} aria-controls="dash-nav" className="flex flex-col items-center gap-0.5 py-1.5 text-[10px] font-semibold text-dash-muted transition-transform duration-150 hover:text-dash-ink active:scale-90">
          <span className="grid place-items-center rounded-full px-2 py-1"><Menu size={20} /></span>
          Menu
        </button>
      </nav>
    </div>
  );
}
