import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, MapPin, Pencil, Phone, ShoppingBag, Wallet, CalendarDays } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import ConfirmDelete from "@/components/portal/ConfirmDelete";
import StatusPill from "@/components/portal/StatusPill";

export const metadata = { title: "Customer" };
const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

export default async function AdminUser({ params }: { params: { id: string } }) {
  await requireAdmin();
  const id = /^\d{1,9}$/.test(params.id) ? Number(params.id) : -1;
  const u = await db.user.findUnique({ where: { id }, select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true, seller: { select: { shopName: true, status: true } } } });
  if (!u) notFound();
  const [orders, orderCount, spent, addresses] = await Promise.all([
    db.order.findMany({ where: { userId: u.id }, orderBy: { id: "desc" }, take: 8, select: { id: true, orderNumber: true, createdAt: true, totalAmount: true, status: true, paymentMethod: true } }),
    db.order.count({ where: { userId: u.id } }),
    db.order.aggregate({ where: { userId: u.id, status: { notIn: ["cancelled", "returned"] } }, _sum: { totalAmount: true } }),
    db.address.findMany({ where: { userId: u.id }, orderBy: { isDefault: "desc" } }),
  ]);
  const deleted = u.email.endsWith("@deleted.invalid");
  const initials = u.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="space-y-5">
      <Link href="/admin/users" className="text-[13px] font-semibold text-srizoni-navy">← Users</Link>
      <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6">
        <span aria-hidden="true" className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-srizoni-navy to-srizoni-blue text-xl font-extrabold text-white">{initials}</span>
        <div className="min-w-0 flex-1">
          <h1 className="text-[24px] font-extrabold tracking-tight text-dash-ink">{u.name}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-dash-muted">
            <span className="rounded-full bg-srizoni-bg px-2.5 py-0.5 text-[11px] font-bold capitalize text-srizoni-ink">{deleted ? "deleted" : u.role}</span>
            <span className="inline-flex items-center gap-1"><Mail aria-hidden="true" className="h-3.5 w-3.5" />{u.email}</span>
            {u.phone ? <span className="inline-flex items-center gap-1"><Phone aria-hidden="true" className="h-3.5 w-3.5" />{u.phone}</span> : null}
            <span className="inline-flex items-center gap-1"><CalendarDays aria-hidden="true" className="h-3.5 w-3.5" />Joined {day(u.createdAt)}</span>
          </p>
          {u.seller ? <p className="mt-1 text-[13px]">Shop: <Link href="/admin/sellers" className="font-semibold text-srizoni-navy">{u.seller.shopName}</Link> ({u.seller.status})</p> : null}
        </div>
        {deleted ? null : (
          <div className="flex gap-2">
            <Link href={`/admin/users/${u.id}/edit`} className="inline-flex items-center gap-1.5 rounded-full bg-srizoni-navy px-4 py-2 text-[13px] font-bold text-white hover:bg-srizoni-navy-dark"><Pencil aria-hidden="true" className="h-4 w-4" />Edit</Link>
            {u.role === "customer" && !u.seller ? <ConfirmDelete endpoint={`/api/admin/users/${u.id}`} name={u.name} title="Delete this customer?" message="Their name, email, mobile, addresses, reviews and cart are removed for good. Past orders stay for the shop's records, without their personal details." done="Customer deleted" afterHref="/admin/users" /> : null}
          </div>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex items-center gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-srizoni-blue/10 text-srizoni-blue"><ShoppingBag aria-hidden="true" className="h-5 w-5" /></span><div><p className="text-[12px] text-dash-muted">Orders</p><p className="text-xl font-extrabold">{orderCount}</p></div></div>
        <div className="flex items-center gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><span className="grid h-10 w-10 place-items-center rounded-xl bg-srizoni-green/10 text-srizoni-green"><Wallet aria-hidden="true" className="h-5 w-5" /></span><div><p className="text-[12px] text-dash-muted">Total spent</p><p className="text-xl font-extrabold">{formatPrice(Number(spent._sum.totalAmount ?? 0))}</p></div></div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
          <h2 className="border-b border-dash-line shadow-dash-xs px-5 py-3 font-bold">Recent orders</h2>
          {orders.length === 0 ? <p className="px-5 py-8 text-center text-[13px] text-dash-muted">No orders yet.</p> : (
            <ul>
              {orders.map((o) => (
                <li key={o.id} className="flex flex-wrap items-center justify-between gap-2 border-t border-dash-line shadow-dash-xs px-5 py-3 text-[13px] first:border-t-0">
                  <div><Link href={`/admin/orders?q=${o.orderNumber}`} className="font-semibold text-srizoni-navy">{o.orderNumber}</Link><p className="text-[12px] text-dash-muted">{day(o.createdAt)} · <span className="uppercase">{o.paymentMethod}</span></p></div>
                  <div className="flex items-center gap-3"><StatusPill status={o.status} /><span className="font-bold">{formatPrice(Number(o.totalAmount))}</span></div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
          <h2 className="border-b border-dash-line shadow-dash-xs px-5 py-3 font-bold">Saved addresses</h2>
          {addresses.length === 0 ? <p className="px-5 py-8 text-center text-[13px] text-dash-muted">None saved.</p> : (
            <ul>
              {addresses.map((a) => (
                <li key={a.id} className="flex gap-2 border-t border-dash-line shadow-dash-xs px-5 py-3 text-[13px] first:border-t-0">
                  <MapPin aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-dash-muted" />
                  <div><p className="font-semibold">{a.label ?? "Address"}{a.isDefault ? <span className="ml-2 rounded-full bg-srizoni-green/10 px-2 py-0.5 text-[10px] font-bold text-srizoni-green">Default</span> : null}</p><p>{a.fullName} · {a.phone}</p><p className="text-dash-muted">{a.address}, {a.district}{a.division ? `, ${a.division}` : ""}</p></div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
