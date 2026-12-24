import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import AdminForm from "@/components/portal/AdminForm";
import ToggleButton from "@/components/portal/ToggleButton";
import { formatPrice } from "@/lib/utils";
import { Zap } from "lucide-react";
import PageHeader from "@/components/dash/PageHeader";
import { Badge, DataTable, EmptyState, ListCard } from "@/components/dash/Table";

export const metadata = { title: "Flash deals" };

export default async function AdminDeals() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const [deals, products] = await Promise.all([
    db.flashDeal.findMany({ orderBy: { id: "desc" }, take: 50, include: { product: { select: { title: true } } } }),
    db.product.findMany({ where: { isActive: true }, orderBy: { title: "asc" }, select: { id: true, title: true, price: true }, take: 500 }),
  ]);
  const now = Date.now();
  const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
  return (
    <div>
      <PageHeader title="Flash deals" description="A live deal replaces the product's price at checkout while its deal stock lasts." />
      <AdminForm
        title="Create a flash deal"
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
      <ListCard toolbar={<h2 className="text-[16px] font-bold">Deals <span className="font-medium text-dash-muted">({deals.length})</span></h2>}>
        <DataTable
          minWidth={900}
          caption="Flash deals"
          cols={[{ label: "Product", main: true }, { label: "Deal price", align: "right" }, { label: "Sold" }, { label: "When" }, { label: "State" }, { label: "Switch" }]}
          empty={<EmptyState icon={Zap} title="No flash deals yet" text="Create one above." />}
          rows={deals.map((d) => {
            const live = d.isActive && d.startTime.getTime() <= now && d.endTime.getTime() > now;
            const ended = d.endTime.getTime() <= now;
            const pct = d.totalStock ? Math.min(100, Math.round((d.soldStock / d.totalStock) * 100)) : 0;
            return {
              key: d.id,
              cells: [
                <b key="p" className="line-clamp-1">{d.product.title}</b>,
                <span key="pr"><b>{formatPrice(Number(d.dealPrice))}</b> <span className="text-dash-muted line-through">{formatPrice(Number(d.originalPrice))}</span></span>,
                <span key="s" className="inline-flex w-full max-w-[160px] flex-col gap-1"><span className="text-[12px]">{d.soldStock} / {d.totalStock}</span><span className="h-1.5 overflow-hidden rounded-full bg-dash-subtle"><span className="block h-full rounded-full bg-dash-cta" style={{ width: `${pct}%` }} /></span></span>,
                <span key="w" className="whitespace-nowrap text-[12px]">{when(d.startTime)} → {when(d.endTime)}</span>,
                live ? <Badge key="st" tone="success">Live</Badge> : ended ? <Badge key="st" tone="muted">Ended</Badge> : d.isActive ? <Badge key="st" tone="info">Scheduled</Badge> : <Badge key="st" tone="muted">Off</Badge>,
                <ToggleButton key="t" endpoint={`/api/admin/deals/${d.id}`} field="isActive" value={d.isActive} onLabel="Enabled — turn off" offLabel="Off — enable" />,
              ],
            };
          })}
        />
      </ListCard>
    </div>
  );
}
