import { requireSeller } from "@/lib/guard";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Seller orders" };

export default async function SellerOrders() {
  const { seller } = await requireSeller();
  const items = await db.orderItem.findMany({ where: { sellerId: seller.id }, orderBy: { id: "desc" }, take: 100, include: { product: { select: { title: true } }, order: { select: { orderNumber: true, status: true, createdAt: true, shippingAddress: true } } } });
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Orders</h1>
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["Order", "Product", "Qty", "Total", "Ship to", "Status"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {items.map((i) => {
              const a = i.order.shippingAddress as { fullName?: string; phone?: string; district?: string; address?: string };
              return (
                <tr key={i.id} className="border-t border-dash-line shadow-dash-xs hover:bg-dash-subtle/60">
                  <td className="px-4 py-3 font-semibold">{i.order.orderNumber}</td>
                  <td className="px-4 py-3">{i.product.title}</td>
                  <td className="px-4 py-3">{i.quantity}</td>
                  <td className="px-4 py-3">{formatPrice(Number(i.totalPrice))}</td>
                  <td className="px-4 py-3">{a.fullName}, {a.phone}<br /><span className="text-dash-muted">{a.address}, {a.district}</span></td>
                  <td className="px-4 py-3 capitalize">{i.order.status}</td>
                </tr>
              );
            })}
            {items.length === 0 ? <tr><td colSpan={6} className="px-4 py-10 text-center text-dash-muted">No orders yet.</td></tr> : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
