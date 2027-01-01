"use client";
import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { Bell, ChevronRight, ClipboardList, Heart, History, LogOut, MapPin, RotateCcw, ShieldCheck, ShoppingCart, Star, Store, Ticket, User, UserCog, Users, Warehouse } from "lucide-react";
import HoverMenu from "@/components/layout/HoverMenu";
import { useUi } from "@/store/uiStore";
import { useRecent } from "@/store/recentStore";
import { formatPrice } from "@/lib/utils";

const ITEMS = [
  { href: "/account/orders", label: "Your orders", icon: ClipboardList },
  { href: "/account/returns", label: "Returns & refunds", icon: RotateCcw },
  { href: "/account/reviews", label: "Your reviews", icon: Star },
  { href: "/account/profile", label: "Your profile", icon: User },
  { href: "/account/coupons", label: "Coupons & offers", icon: Ticket },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/history", label: "Browsing history", icon: History },
  { href: "/account/addresses", label: "Addresses", icon: MapPin },
  { href: "/account/profile#security", label: "Account security", icon: ShieldCheck },
  { href: "/account/support/notification-settings", label: "Notifications", icon: Bell },
];

/** "Hello, name / Orders & Account": points at it and you get your recent views on the left and your account on the right. */
export default function AccountMenu({ compact }: { compact: boolean }) {
  const { data: session } = useSession();
  const openSignIn = useUi((s) => s.openSignIn);
  const recent = useRecent((s) => s.items).slice(0, 7);
  const user = session?.user;
  if (!user) return null;
  const name = user.name ?? "My account";
  const row = "flex items-center gap-3 rounded-lg px-3 py-2 text-[14px] text-srizoni-ink hover:bg-srizoni-bg hover:text-srizoni-ink";
  return (
    <HoverMenu
      id="account-menu"
      label="Orders & Account"
      panelClassName="w-[min(640px,92vw)]"
      trigger={
        <span className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 ${compact ? "text-white hover:bg-white/10" : "text-srizoni-navy hover:bg-srizoni-bg"}`}>
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-srizoni-navy text-[13px] font-extrabold text-white" aria-hidden="true">{name[0]?.toUpperCase()}</span>
          <span className="hidden text-left leading-tight md:block"><span className="block max-w-[110px] truncate text-[12px] font-medium">Hello, {name}</span><span className="block text-[13px] font-bold">Orders &amp; Account</span></span>
        </span>
      }
    >
      {(close) => (
        <div className="grid max-h-[80vh] overflow-y-auto rounded-2xl border border-[#eee] bg-white text-srizoni-ink shadow-2xl sm:grid-cols-[250px_1fr]">
          <section aria-label="Inspired by your recent views" className="hidden border-r border-[#eee] p-4 sm:block">
            <h3 className="mb-3 flex items-center gap-1 text-[14px] font-extrabold">Inspired by recent views <ChevronRight size={15} aria-hidden="true" /></h3>
            {recent.length === 0 ? <p className="text-[13px] text-srizoni-muted">Products you look at will show up here.</p> : (
              <ul className="space-y-3">
                {recent.map((p) => (
                  <li key={p.id} className="flex items-center gap-3">
                    <Link href={`/product/${p.slug}`} onClick={close} className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-srizoni-bg"><ProductImage src={p.image} alt="" sizes="56px" className="object-cover" /></Link>
                    <div className="min-w-0 flex-1"><Link href={`/product/${p.slug}`} onClick={close} className="line-clamp-1 text-[12px] font-medium text-srizoni-ink hover:text-srizoni-orange">{p.title}</Link><span className="text-[14px] font-extrabold text-srizoni-ink">{formatPrice(p.price)}</span></div>
                    <Link href={`/product/${p.slug}`} onClick={close} aria-label={`View ${p.title}`} className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-[#ddd] text-srizoni-ink hover:bg-srizoni-bg"><ShoppingCart size={15} aria-hidden="true" /></Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section aria-label="Your account" className="p-4">
            <Link href="/account" onClick={close} className="mb-2 flex items-center gap-3 rounded-lg px-1 py-1 text-srizoni-ink hover:text-srizoni-ink"><span className="grid h-11 w-11 place-items-center rounded-full bg-srizoni-navy text-[17px] font-extrabold text-white" aria-hidden="true">{name[0]?.toUpperCase()}</span><span className="min-w-0"><b className="block truncate text-[17px]">{name}</b><span className="text-[12px] text-srizoni-muted">My account</span></span></Link>
            <ul className="mt-2 border-t border-[#eee] pt-2">
              {user.role === "seller" ? <li><Link href="/seller" onClick={close} className={row}><Store size={17} aria-hidden="true" />Seller dashboard</Link></li> : null}
              {user.role === "hub_staff" ? <li><Link href="/hub" onClick={close} className={row}><Warehouse size={17} aria-hidden="true" />Hub desk</Link></li> : null}
              {user.role === "admin" ? <li><Link href="/admin" onClick={close} className={row}><UserCog size={17} aria-hidden="true" />Admin panel</Link></li> : null}
              {ITEMS.map(({ href, label, icon: Icon }) => <li key={label}><Link href={href} onClick={close} className={row}><Icon size={17} aria-hidden="true" />{label}</Link></li>)}
            </ul>
            <ul className="mt-2 border-t border-[#eee] pt-2">
              <li><button type="button" onClick={() => { close(); signOut({ redirect: false }).then(openSignIn); }} className={`${row} w-full text-left`}><Users size={17} aria-hidden="true" />Switch accounts</button></li>
              <li><button type="button" onClick={() => signOut({ callbackUrl: "/" })} className={`${row} w-full text-left`}><LogOut size={17} aria-hidden="true" />Sign out</button></li>
            </ul>
          </section>
        </div>
      )}
    </HoverMenu>
  );
}
