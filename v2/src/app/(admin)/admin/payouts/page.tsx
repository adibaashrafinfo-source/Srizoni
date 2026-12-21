import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import { owedBySeller } from "@/lib/payouts";
import { CreatePayoutButton, MarkPaidForm } from "@/components/portal/PayoutActions";

export const metadata = { title: "Payouts" };
export const dynamic = "force-dynamic";

export default async function AdminPayouts() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const [owed, payouts] = await Promise.all([
    owedBySeller(),
    db.payout.findMany({ orderBy: { id: "desc" }, take: 100, include: { seller: { select: { shopName: true } }, _count: { select: { items: true } } } }),
  ]);
  const sellers = owed.size ? await db.seller.findMany({ where: { id: { in: [...owed.keys()] } }, select: { id: true, shopName: true } }) : [];
  return (
    <div className="space-y-8">
      <section>
        <h1 className="mb-1 text-[22px] font-extrabold text-srizoni-navy">Payouts</h1>
        <p className="mb-4 text-[13px] text-srizoni-muted">Owed = delivered orders whose money reached us (cash on delivery, or a wallet payment marked paid), minus the commission frozen on each line.</p>
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-srizoni-bg/80 text-[11px] uppercase tracking-wide text-srizoni-muted"><tr>{["Seller", "Order lines", "Owed", ""].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {sellers.map((s) => { const o = owed.get(s.id)!; return (
                <tr key={s.id} className="border-t border-[#eee] hover:bg-srizoni-bg/50"><td className="px-4 py-3 font-semibold">{s.shopName}</td><td className="px-4 py-3">{o.lines}</td><td className="px-4 py-3">{formatPrice(o.cents / 100)}</td><td className="px-4 py-3"><CreatePayoutButton sellerId={s.id} /></td></tr>
              ); })}
              {sellers.length === 0 ? <tr><td colSpan={4} className="px-4 py-8 text-center text-srizoni-muted">Nothing is waiting to be paid out.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
      <section>
        <h2 className="mb-3 text-[17px] font-extrabold text-srizoni-navy">Payout history</h2>
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-srizoni-bg/80 text-[11px] uppercase tracking-wide text-srizoni-muted"><tr>{["#", "Seller", "Lines", "Amount", "Status / reference"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
            <tbody>
              {payouts.map((p) => (
                <tr key={p.id} className="border-t border-[#eee] align-top">
                  <td className="px-4 py-3 font-semibold">{p.id}<div className="font-normal text-srizoni-muted">{p.createdAt.toLocaleDateString("en-GB")}</div></td>
                  <td className="px-4 py-3">{p.seller.shopName}</td>
                  <td className="px-4 py-3">{p._count.items}</td>
                  <td className="px-4 py-3">{formatPrice(Number(p.amount))}</td>
                  <td className="px-4 py-3">{p.status === "paid" ? <><span className="font-bold text-srizoni-green">Paid</span> · {p.method}<div className="text-srizoni-muted">{p.reference} · {p.paidAt?.toLocaleDateString("en-GB")}</div></> : <MarkPaidForm id={p.id} />}</td>
                </tr>
              ))}
              {payouts.length === 0 ? <tr><td colSpan={5} className="px-4 py-8 text-center text-srizoni-muted">No payouts yet.</td></tr> : null}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
