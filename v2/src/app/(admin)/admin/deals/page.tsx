import { requireAdmin } from "@/lib/guard";
import EmptyRows from "@/components/portal/EmptyRows";
import { db } from "@/lib/db";
import AdminForm from "@/components/portal/AdminForm";
import ToggleButton from "@/components/portal/ToggleButton";
import { formatPrice } from "@/lib/utils";

export const metadata = { title: "Flash deals" };

export default async function AdminDeals() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const [deals, products] = await Promise.all([
    db.flashDeal.findMany({ orderBy: { id: "desc" }, take: 50, include: { product: { select: { title: true } } } }),
    db.product.findMany({ where: { isActive: true }, orderBy: { title: "asc" }, select: { id: true, title: true, price: true }, take: 500 }),
  ]);
  const now = Date.now();
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Flash deals</h1>
      <AdminForm
        endpoint="/api/admin/deals"
        submitLabel="Create deal"
        fields={[
          { name: "productId", label: "Product", type: "select", options: products.map((p) => ({ value: String(p.id), label: `${p.title} (${formatPrice(Number(p.price))})` })) },
          { name: "dealPrice", label: "Deal price (৳)", type: "number", required: true },
          { name: "totalStock", label: "Deal stock", type: "number", required: true, defaultValue: "50" },
          { name: "startTime", label: "Starts", type: "datetime-local", required: true },
          { name: "endTime", label: "Ends", type: "datetime-local", required: true },
        ]}
        kind="deal"
      />
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["Product", "Deal price", "Sold / stock", "Window", "State"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {deals.length === 0 ? <EmptyRows cols={5}>No flash deals yet. Create one above.</EmptyRows> : null}
            {deals.map((d) => {
              const live = d.isActive && d.startTime.getTime() <= now && d.endTime.getTime() > now;
              return (
                <tr key={d.id} className="border-t border-dash-line shadow-dash-xs hover:bg-dash-subtle/60">
                  <td className="px-4 py-3 font-semibold">{d.product.title}</td>
                  <td className="px-4 py-3">{formatPrice(Number(d.dealPrice))} <span className="text-srizoni-faint line-through">{formatPrice(Number(d.originalPrice))}</span></td>
                  <td className="px-4 py-3">{d.soldStock} / {d.totalStock}</td>
                  <td className="px-4 py-3">{d.startTime.toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })} → {d.endTime.toLocaleString("en-GB", { timeZone: "Asia/Dhaka" })}</td>
                  <td className="px-4 py-3"><div className="mb-1 text-[11px] font-bold">{live ? "LIVE" : d.endTime.getTime() <= now ? "Ended" : d.isActive ? "Scheduled" : "Off"}</div><ToggleButton endpoint={`/api/admin/deals/${d.id}`} field="isActive" value={d.isActive} onLabel="Enabled — turn off" offLabel="Off — enable" /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
