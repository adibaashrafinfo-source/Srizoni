import { requireAdmin } from "@/lib/guard";
import EmptyRows from "@/components/portal/EmptyRows";
import { db } from "@/lib/db";
import AdminForm from "@/components/portal/AdminForm";
import ToggleButton from "@/components/portal/ToggleButton";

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
  return (
    <div>
      <h1 className="mb-4 text-[24px] font-extrabold tracking-tight text-dash-ink">Promo codes</h1>
      <section aria-label="Spin wheel" className="mb-5 flex flex-wrap items-center gap-x-6 gap-y-1 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-4 text-[13px]">
        <b className="text-srizoni-navy">Spin wheel</b>
        <span>{spins} spins</span><span>{spinIssued} codes won</span><span>{spinUsed} used at checkout</span>
        <span className="text-dash-muted">Turn it on or off in Storefront content.</span>
      </section>
      <AdminForm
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
      <div className="overflow-x-auto rounded-2xl border border-dash-line bg-dash-surface shadow-dash-xs">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-dash-subtle text-[11px] uppercase tracking-wide text-dash-muted"><tr>{["Code", "Discount", "Min order", "Used", "Expires", "Status"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {promos.length === 0 ? <EmptyRows cols={6}>No promo codes yet. Create one above.</EmptyRows> : null}
            {promos.map((p) => (
              <tr key={p.id} className="border-t border-dash-line shadow-dash-xs hover:bg-dash-subtle/60">
                <td className="px-4 py-3 font-bold">{p.code}</td>
                <td className="px-4 py-3">{p.discountType === "percentage" ? `${Number(p.discountValue)}%` : p.discountType === "free_shipping" ? "Free shipping" : `৳${Number(p.discountValue)}`}</td>
                <td className="px-4 py-3">৳{Number(p.minOrderAmount)}</td>
                <td className="px-4 py-3">{p.usedCount}{p.maxUses ? ` / ${p.maxUses}` : ""}</td>
                <td className="px-4 py-3">{p.expiresAt ? p.expiresAt.toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) : "—"}</td>
                <td className="px-4 py-3"><ToggleButton endpoint={`/api/admin/promos/${p.id}`} field="isActive" value={p.isActive} onLabel="Active — disable" offLabel="Disabled — enable" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
