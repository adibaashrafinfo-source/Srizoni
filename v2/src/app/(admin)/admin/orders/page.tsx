import { requireAdmin } from "@/lib/guard";
import EmptyRows from "@/components/portal/EmptyRows";
import { db } from "@/lib/db";
import { formatPrice } from "@/lib/utils";
import OrderActions from "@/components/portal/OrderActions";

export const metadata = { title: "Orders" };

export default async function AdminOrders() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const orders = await db.order.findMany({ orderBy: { id: "desc" }, take: 100, include: { user: { select: { name: true, email: true } } } });
  return (
    <div>
      <h1 className="mb-4 text-[22px] font-extrabold text-srizoni-navy">Orders</h1>
      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-black/5">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-srizoni-bg/80 text-[11px] uppercase tracking-wide text-srizoni-muted"><tr>{["Order", "Customer", "Total", "Payment", "Status / actions"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {orders.length === 0 ? <EmptyRows cols={5}>No orders yet.</EmptyRows> : null}
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-[#eee] align-top">
                <td className="px-4 py-3 font-semibold">{o.orderNumber}<div className="font-normal text-srizoni-muted">{o.createdAt.toLocaleDateString("en-GB")}</div></td>
                <td className="px-4 py-3">{o.user.name}<div className="text-srizoni-muted">{o.user.email}</div></td>
                <td className="px-4 py-3">{formatPrice(Number(o.totalAmount))}</td>
                <td className="px-4 py-3 uppercase">{o.paymentMethod}<div className="normal-case text-srizoni-muted">{o.paymentStatus}</div>{o.paymentReference ? <div className="mt-1 normal-case"><span className="text-srizoni-muted">TrxID</span> <b>{o.paymentReference}</b><br /><span className="text-srizoni-muted">from</span> {o.paymentSender}</div> : o.paymentMethod !== "cod" ? <div className="mt-1 normal-case text-srizoni-orange">No TrxID sent yet</div> : null}</td>
                <td className="px-4 py-3"><OrderActions id={o.id} status={o.status} paymentStatus={o.paymentStatus} courier={o.courier} trackingNumber={o.trackingNumber} estimatedDelivery={o.estimatedDelivery ? o.estimatedDelivery.toISOString() : null} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
