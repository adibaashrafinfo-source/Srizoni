import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { eligibleWhere, lineSelect, netPayableCents, sellerDebts } from "@/lib/payouts";

export const metadata = { title: "Payouts" };
export const dynamic = "force-dynamic";

export default async function SellerPayouts() {
  const { seller } = await requireSeller();
  const [ready, payouts] = await Promise.all([
    db.orderItem.findMany({ where: eligibleWhere(seller.id), select: lineSelect }),
    db.payout.findMany({ where: { sellerId: seller.id }, orderBy: { id: "desc" }, take: 100 }),
  ]);
  const readyCents = ready.reduce((s, i) => s + netPayableCents(i), 0) - (await sellerDebts(seller.id)).cents;
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Payouts</h1>
      <div className="mb-6 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5">
        <div className="text-[13px] text-dash-muted">Ready for the next payout (after commission)</div>
        <div className="text-[26px] font-extrabold text-dash-ink">{formatPrice(readyCents / 100)}</div>
        <div className="text-[12px] text-dash-muted">{ready.length} delivered order line(s). Payouts are sent by the marketplace team and shown below with their transfer reference.</div>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["#", "Created", "Amount", "Status", "Method / reference"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {payouts.map((p) => (
              <tr key={p.id} className="border-t border-dash-line shadow-dash-xs hover:bg-dash-subtle/60">
                <td className="px-4 py-3 font-semibold">{p.id}</td>
                <td className="px-4 py-3">{p.createdAt.toLocaleDateString("en-GB")}</td>
                <td className="px-4 py-3">{formatPrice(Number(p.amount))}</td>
                <td className="px-4 py-3 capitalize">{p.status === "paid" ? <span className="font-bold text-srizoni-green">Paid</span> : "Being prepared"}</td>
                <td className="px-4 py-3">{p.status === "paid" ? <>{p.method} · {p.reference}<div className="text-dash-muted">{p.paidAt?.toLocaleDateString("en-GB")}</div></> : "—"}</td>
              </tr>
            ))}
            {payouts.length === 0 ? <tr><td colSpan={5} className="px-4 py-10 text-center text-dash-muted">No payouts yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
