import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { Stat } from "@/components/portal/Stat";
import AreaChart from "@/components/dash/AreaChart";

export const metadata = { title: "Sales analytics" };
const DAYS = 30;
const dayKey = (d: Date) => d.toISOString().slice(0, 10);

export default async function SellerAnalytics() {
  const { seller } = await requireSeller();
  const since = new Date(Date.now() - DAYS * 86_400_000);
  since.setHours(0, 0, 0, 0);
  const items = await db.orderItem.findMany({
    where: { sellerId: seller.id, order: { createdAt: { gte: since }, status: { notIn: ["cancelled", "returned"] } } },
    select: { quantity: true, totalPrice: true, commissionRate: true, product: { select: { id: true, title: true } }, order: { select: { createdAt: true, status: true } } },
  });

  const perDay = new Map<string, number>();
  for (let i = 0; i < DAYS; i++) perDay.set(dayKey(new Date(since.getTime() + i * 86_400_000)), 0);
  const byProduct = new Map<number, { title: string; qty: number; revenue: number }>();
  const byStatus = new Map<string, number>();
  let revenue = 0, commission = 0;
  for (const it of items) {
    const amount = Number(it.totalPrice);
    revenue += amount;
    commission += (amount * Number(it.commissionRate)) / 100;
    const k = dayKey(it.order.createdAt);
    perDay.set(k, (perDay.get(k) ?? 0) + amount);
    const p = byProduct.get(it.product.id) ?? { title: it.product.title, qty: 0, revenue: 0 };
    p.qty += it.quantity; p.revenue += amount; byProduct.set(it.product.id, p);
    byStatus.set(it.order.status, (byStatus.get(it.order.status) ?? 0) + 1);
  }
  const days = Array.from(perDay.entries());
  const top = Array.from(byProduct.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 5);

  return (
    <div className="space-y-4">
      <h1 className="text-[24px] font-extrabold tracking-tight text-dash-ink">Sales analytics <span className="text-[13px] font-medium text-dash-muted">last {DAYS} days</span></h1>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Gross sales" value={formatPrice(revenue)} tone="orange" />
        <Stat label="Commission to Srizoni" value={formatPrice(commission)} />
        <Stat label="Your share" value={formatPrice(revenue - commission)} tone="green" />
        <Stat label="Items sold" value={items.reduce((n, i) => n + i.quantity, 0)} />
      </div>
      <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <h2 className="mb-3 font-extrabold text-dash-ink">Daily sales</h2>
        <AreaChart points={days.map(([d, v]) => ({ label: `${Number(d.slice(8))} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(d.slice(5, 7)) - 1]}`, value: v }))} summary={`Daily sales for the last ${DAYS} days: ${formatPrice(revenue)} in total.`} />
      </section>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
          <h2 className="mb-3 font-extrabold text-dash-ink">Top products</h2>
          {top.length === 0 ? <p className="text-sm text-dash-muted">No sales in this period yet.</p> : (
            <ol className="space-y-2 text-[13px]">{top.map((p, i) => <li key={p.title} className="flex items-center gap-3"><span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-dash-accent-soft text-dash-accent text-[11px] font-bold text-white">{i + 1}</span><span className="min-w-0 flex-1 truncate">{p.title}</span><span className="text-dash-muted">×{p.qty}</span><b>{formatPrice(p.revenue)}</b></li>)}</ol>
          )}
        </section>
        <section className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
          <h2 className="mb-3 font-extrabold text-dash-ink">Order status</h2>
          {byStatus.size === 0 ? <p className="text-sm text-dash-muted">No orders in this period yet.</p> : (
            <ul className="space-y-2 text-[13px]">{Array.from(byStatus.entries()).map(([s, n]) => <li key={s} className="flex items-center gap-3"><span className="w-24 capitalize">{s}</span><span className="h-2 flex-1 overflow-hidden rounded-full bg-dash-subtle"><span className="block h-full rounded-full bg-srizoni-green" style={{ width: `${(n / items.length) * 100}%` }} /></span><b>{n}</b></li>)}</ul>
          )}
        </section>
      </div>
    </div>
  );
}
