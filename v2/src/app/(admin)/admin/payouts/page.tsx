import { Banknote, Wallet } from "lucide-react";
import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { owedBySeller } from "@/lib/payouts";
import { CreatePayoutButton, MarkPaidForm } from "@/components/portal/PayoutActions";
import PageHeader from "@/components/dash/PageHeader";
import { Badge, DataTable, EmptyState, ListCard } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";

export const metadata = { title: "Payouts" };
export const dynamic = "force-dynamic";
const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

export default async function AdminPayouts() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const [owed, payouts] = await Promise.all([
    owedBySeller(),
    db.payout.findMany({ orderBy: { id: "desc" }, take: 100, include: { seller: { select: { shopName: true } }, _count: { select: { items: true } } } }),
  ]);
  const sellers = owed.size ? await db.seller.findMany({ where: { id: { in: [...owed.keys()] } }, select: { id: true, shopName: true } }) : [];
  const owedTotal = [...owed.values()].reduce((n, o) => n + o.cents, 0) / 100;
  const unpaid = payouts.filter((p) => p.status !== "paid");
  const paidTotal = payouts.filter((p) => p.status === "paid").reduce((n, p) => n + Number(p.amount), 0);
  const stats = [
    { label: "Owed to sellers now", value: formatPrice(owedTotal), sub: `${sellers.length} shop${sellers.length === 1 ? "" : "s"}`, icon: Wallet },
    { label: "Prepared, not yet paid", value: formatPrice(unpaid.reduce((n, p) => n + Number(p.amount), 0)), sub: `${unpaid.length} payout${unpaid.length === 1 ? "" : "s"}`, icon: Banknote },
    { label: "Paid out (last 100)", value: formatPrice(paidTotal), sub: "with transfer reference", icon: Banknote },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Payouts" description="Owed = delivered orders whose money reached us (cash on delivery, or a wallet payment marked paid), minus the commission frozen on each line." />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className={`${card} flex items-center gap-3 p-4`}>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-dash-accent-soft text-dash-accent"><s.icon size={20} aria-hidden="true" /></span>
            <div className="min-w-0"><p className="text-[13px] text-dash-muted">{s.label}</p><p className="text-[22px] font-extrabold leading-tight tracking-tight">{s.value}</p><p className="text-[12px] text-dash-muted">{s.sub}</p></div>
          </div>
        ))}
      </div>
      <ListCard toolbar={<h2 className="text-[16px] font-bold">Ready to pay</h2>}>
        <DataTable
          minWidth={600}
          caption="Sellers owed money"
          cols={[{ label: "Seller", main: true }, { label: "Order lines", align: "right" }, { label: "Owed", align: "right" }, { label: "Action", align: "right" }]}
          empty={<EmptyState icon={Wallet} title="Nothing is waiting to be paid out" text="Shops appear here once their orders are delivered and paid." />}
          rows={sellers.map((s) => { const o = owed.get(s.id)!; return { key: s.id, cells: [<b key="s">{s.shopName}</b>, o.lines, <b key="o">{formatPrice(o.cents / 100)}</b>, <CreatePayoutButton key="c" sellerId={s.id} />] }; })}
        />
      </ListCard>
      <ListCard toolbar={<h2 className="text-[16px] font-bold">Payout history</h2>}>
        <DataTable
          minWidth={820}
          caption="Payout history"
          cols={[{ label: "Payout", main: true }, { label: "Seller" }, { label: "Lines", align: "right" }, { label: "Amount", align: "right" }, { label: "Status" }, { label: "Reference / mark paid" }]}
          empty={<EmptyState icon={Banknote} title="No payouts yet" />}
          rows={payouts.map((p) => ({
            key: p.id,
            cells: [
              <span key="i"><b>#{p.id}</b><span className="ml-2 text-[12px] text-dash-muted">{day(p.createdAt)}</span></span>,
              p.seller.shopName,
              p._count.items,
              <b key="a">{formatPrice(Number(p.amount))}</b>,
              p.status === "paid" ? <Badge key="st" tone="success">Paid</Badge> : <Badge key="st" tone="warning">To pay</Badge>,
              p.status === "paid" ? <span key="r" className="text-[13px]">{p.method} · <b className="font-mono">{p.reference}</b><span className="block text-[12px] text-dash-muted">{p.paidAt ? day(p.paidAt) : ""}</span></span> : <MarkPaidForm key="m" id={p.id} />,
            ],
          }))}
        />
      </ListCard>
    </div>
  );
}
