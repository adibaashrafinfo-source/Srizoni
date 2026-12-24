import { requireAdmin } from "@/lib/guard";
import { db } from "@/lib/db";
import AdminForm from "@/components/portal/AdminForm";
import ToggleButton from "@/components/portal/ToggleButton";
import { Dices, TicketPercent } from "lucide-react";
import PageHeader from "@/components/dash/PageHeader";
import { Badge, DataTable, EmptyState, ListCard } from "@/components/dash/Table";
import { card } from "@/components/dash/ui";

export const metadata = { title: "Promo codes" };

export default async function AdminPromos() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  // Spin-wheel codes are single-use and numerous: summarised here instead of listed one by one.
  const [promos, spinIssued, spinUsed, spins] = await Promise.all([
    db.promoCode.findMany({ where: { source: null }, orderBy: { id: "desc" } }),
    db.promoCode.count({ where: { source: "spin" } }),
    db.promoCode.count({ where: { source: "spin", usedCount: { gt: 0 } } }),
    db.spinEntry.count(),
  ]);
  const now = Date.now();
  const when = (d: Date) => d.toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
  return (
    <div>
      <PageHeader title="Promo codes" description="Codes shoppers type at checkout. Each one is checked again when the order is placed." />
      <section aria-label="Spin wheel" className={`${card} mb-5 flex flex-wrap items-center gap-x-6 gap-y-2 p-4 text-[13px]`}>
        <span className="flex items-center gap-2 font-bold"><span className="grid h-9 w-9 place-items-center rounded-xl bg-dash-accent-soft text-dash-accent"><Dices size={18} aria-hidden="true" /></span>Spin wheel</span>
        <span><b className="text-[15px]">{spins}</b> spins</span><span><b className="text-[15px]">{spinIssued}</b> codes won</span><span><b className="text-[15px]">{spinUsed}</b> used at checkout</span>
        <span className="text-dash-muted">Turn it on or off in Storefront content.</span>
      </section>
      <AdminForm
        title="Create a promo code"
        endpoint="/api/admin/promos"
        submitLabel="Create code"
        fields={[
          { name: "code", label: "Code", placeholder: "EID25", required: true },
          { name: "discountType", label: "Type", type: "select", options: [{ value: "percentage", label: "Percentage (%)" }, { value: "fixed", label: "Fixed (৳)" }, { value: "free_shipping", label: "Free shipping" }], defaultValue: "percentage" },
          { name: "discountValue", label: "Value (0 for free shipping)", type: "number", required: true },
          { name: "minOrderAmount", label: "Minimum order (৳)", type: "number", defaultValue: "0" },
          { name: "maxUses", label: "Max uses (blank = unlimited)", type: "number" },
          { name: "expiresAt", label: "Expires (optional)", type: "datetime-local" },
        ]}
        kind="promo"
      />
      <ListCard toolbar={<h2 className="text-[16px] font-bold">Codes <span className="font-medium text-dash-muted">({promos.length})</span></h2>}>
        <DataTable
          minWidth={820}
          caption="Promo codes"
          cols={[{ label: "Code", main: true }, { label: "Discount" }, { label: "Min order", align: "right" }, { label: "Used", align: "right" }, { label: "Expires" }, { label: "Status" }]}
          empty={<EmptyState icon={TicketPercent} title="No promo codes yet" text="Create one above." />}
          rows={promos.map((p) => {
            const expired = p.expiresAt ? p.expiresAt.getTime() <= now : false;
            const full = p.maxUses ? p.usedCount >= p.maxUses : false;
            return {
              key: p.id,
              cells: [
                <span key="c" className="inline-flex items-center gap-2"><b className="rounded-lg border border-dashed border-dash-accent/50 bg-dash-accent-soft px-2 py-0.5 font-mono text-dash-accent">{p.code}</b>{expired ? <Badge tone="muted">Expired</Badge> : full ? <Badge tone="muted">Used up</Badge> : null}</span>,
                p.discountType === "percentage" ? `${Number(p.discountValue)}% off` : p.discountType === "free_shipping" ? "Free shipping" : `৳${Number(p.discountValue)} off`,
                `৳${Number(p.minOrderAmount)}`,
                <span key="u">{p.usedCount}{p.maxUses ? <span className="text-dash-muted"> / {p.maxUses}</span> : null}</span>,
                p.expiresAt ? when(p.expiresAt) : <span key="e" className="text-dash-muted">Never</span>,
                <ToggleButton key="t" endpoint={`/api/admin/promos/${p.id}`} field="isActive" value={p.isActive} onLabel="Active — disable" offLabel="Disabled — enable" />,
              ],
            };
          })}
        />
      </ListCard>
    </div>
  );
}
