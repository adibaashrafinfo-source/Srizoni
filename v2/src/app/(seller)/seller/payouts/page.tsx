import { Banknote, Wallet } from "lucide-react";
import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { eligibleWhere, lineSelect, netPayableCents, sellerDebts } from "@/lib/payouts";
import PageHeader from "@/components/dash/PageHeader";
import { Badge, DataTable, EmptyState, ListCard } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";

export const metadata = { title: "Payouts" };
export const dynamic = "force-dynamic";
const day = (d: Date) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

export default async function SellerPayouts() {
  const { seller } = await requireSeller();
  const [ready, payouts] = await Promise.all([
    db.orderItem.findMany({ where: eligibleWhere(seller.id), select: lineSelect }),
    db.payout.findMany({ where: { sellerId: seller.id }, orderBy: { id: "desc" }, take: 100 }),
  ]);
  const debts = await sellerDebts(seller.id);
  const readyCents = ready.reduce((s, i) => s + netPayableCents(i), 0) - debts.cents;
  const paid = payouts.filter((p) => p.status === "paid");
  const preparing = payouts.filter((p) => p.status !== "paid");
  return (
    <div className="space-y-5">
      <PageHeader title="Payouts" description="Money from delivered orders, after Srizoni's commission. The marketplace team sends it in batches and adds the transfer reference here. A cash-on-delivery sale you sent with your own courier counts once Srizoni has received the cash." />
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-srizoni-green to-srizoni-navy p-5 text-white shadow-dash-sm">
          <Wallet aria-hidden="true" className="absolute -right-3 -top-3 h-24 w-24 text-white/10" />
          <p className="text-[13px] font-semibold text-white/90">Ready for your next payout</p>
          <p className="mt-1 text-[32px] font-extrabold leading-tight tracking-tight">{formatPrice(readyCents / 100)}</p>
          <p className="text-[13px] text-white/90">{ready.length} delivered order line{ready.length === 1 ? "" : "s"}{debts.cents ? ` · ${formatPrice(debts.cents / 100)} refund taken off` : ""}</p>
        </div>
        <div className={`${card} p-5`}><p className="text-[13px] text-dash-muted">Being prepared</p><p className="mt-1 text-[22px] font-extrabold">{formatPrice(preparing.reduce((n, p) => n + Number(p.amount), 0))}</p><p className="text-[12px] text-dash-muted">{preparing.length} payout{preparing.length === 1 ? "" : "s"} on the way</p></div>
        <div className={`${card} p-5`}><p className="text-[13px] text-dash-muted">Paid to you</p><p className="mt-1 text-[22px] font-extrabold">{formatPrice(paid.reduce((n, p) => n + Number(p.amount), 0))}</p><p className="text-[12px] text-dash-muted">{paid.length} payout{paid.length === 1 ? "" : "s"}{paid[0]?.paidAt ? `, last ${day(paid[0].paidAt)}` : ""}</p></div>
      </div>
      <ListCard toolbar={<h2 className="text-[16px] font-bold">Payout history</h2>}>
        <DataTable
          minWidth={700}
          caption="Payout history"
          cols={[{ label: "Payout", main: true }, { label: "Amount", align: "right" }, { label: "Status" }, { label: "Method and reference" }]}
          empty={<EmptyState icon={Banknote} title="No payouts yet" text="Your first payout is prepared once delivered orders add up." />}
          rows={payouts.map((p) => ({
            key: p.id,
            cells: [
              <span key="i"><b>#{p.id}</b><span className="ml-2 text-[12px] text-dash-muted">{day(p.createdAt)}</span></span>,
              <b key="a">{formatPrice(Number(p.amount))}</b>,
              p.status === "paid" ? <Badge key="s" tone="success">Paid</Badge> : <Badge key="s" tone="warning">Being prepared</Badge>,
              p.status === "paid" ? <span key="r">{p.method} · <b className="font-mono">{p.reference}</b>{p.paidAt ? <span className="block text-[12px] text-dash-muted">{day(p.paidAt)}</span> : null}</span> : <span key="r" className="text-dash-muted">—</span>,
            ],
          }))}
        />
      </ListCard>
    </div>
  );
}
