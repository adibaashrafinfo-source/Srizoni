import Link from "next/link";
import { requireUser } from "@/lib/guard";
import { db } from "@/lib/db";

export const metadata = { title: "My account" };

export default async function AccountPage() {
  const user = await requireUser();
  const [row, orderCount, seller] = await Promise.all([db.user.findUnique({ where: { id: user.id } }), db.order.count({ where: { userId: user.id } }), db.seller.findUnique({ where: { userId: user.id } })]);
  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <section className="rounded-2xl bg-white p-6">
        <h1 className="text-[22px] font-extrabold text-srizoni-navy">Hello, {row?.name}</h1>
        <dl className="mt-3 grid gap-2 text-[14px] sm:grid-cols-2">
          <div><dt className="text-srizoni-muted">Email</dt><dd className="font-semibold">{row?.email}</dd></div>
          <div><dt className="text-srizoni-muted">Mobile</dt><dd className="font-semibold">{row?.phone ?? "—"}</dd></div>
        </dl>
      </section>
      <section className="grid gap-3 sm:grid-cols-2">
        <Link href="/account/orders" className="rounded-2xl bg-white p-6 text-srizoni-ink hover:shadow-md"><div className="text-[13px] text-srizoni-muted">My orders</div><div className="text-3xl font-extrabold text-srizoni-orange">{orderCount}</div></Link>
        <div className="rounded-2xl bg-white p-6">
          <div className="text-[13px] text-srizoni-muted">Selling on Srizoni</div>
          {seller ? (
            <div className="mt-1 text-[14px]"><b>{seller.shopName}</b> — {seller.status === "approved" ? <Link href="/seller" className="font-semibold">Open seller dashboard</Link> : <span className="font-semibold text-srizoni-orange">{seller.status === "pending" ? "awaiting approval" : "suspended"}</span>}</div>
          ) : <Link href="/sell" className="mt-1 inline-block text-[14px] font-semibold">Open your shop</Link>}
        </div>
      </section>
      <p className="text-center text-[13px] text-srizoni-muted"><Link href="/privacy" className="font-semibold">Privacy policy</Link> · <Link href="/account/delete" className="font-semibold text-srizoni-pink">Delete my account</Link></p>
    </div>
  );
}
