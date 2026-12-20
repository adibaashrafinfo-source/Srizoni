import { requireAdmin } from "@/lib/guard";
import EmptyRows from "@/components/portal/EmptyRows";
import { db } from "@/lib/db";
import AdminForm from "@/components/portal/AdminForm";
import ToggleButton from "@/components/portal/ToggleButton";

export const metadata = { title: "Promo codes" };

export default async function AdminPromos() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const promos = await db.promoCode.findMany({ orderBy: { id: "desc" } });
  return (
    <div>
      <h1 className="mb-4 text-[22px] font-extrabold text-srizoni-navy">Promo codes</h1>
      <AdminForm
        endpoint="/api/admin/promos"
        submitLabel="Create code"
        fields={[
          { name: "code", label: "Code", placeholder: "EID25", required: true },
          { name: "discountType", label: "Type", type: "select", options: [{ value: "percentage", label: "Percentage (%)" }, { value: "fixed", label: "Fixed (৳)" }], defaultValue: "percentage" },
          { name: "discountValue", label: "Value", type: "number", required: true },
          { name: "minOrderAmount", label: "Minimum order (৳)", type: "number", defaultValue: "0" },
          { name: "maxUses", label: "Max uses (blank = unlimited)", type: "number" },
          { name: "expiresAt", label: "Expires (optional)", type: "datetime-local" },
        ]}
        kind="promo"
      />
      <div className="overflow-x-auto rounded-2xl bg-white">
        <table className="w-full text-left text-[13px]">
          <thead className="bg-srizoni-bg text-srizoni-muted"><tr>{["Code", "Discount", "Min order", "Used", "Expires", "Status"].map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>
            {promos.length === 0 ? <EmptyRows cols={6}>No promo codes yet. Create one above.</EmptyRows> : null}
            {promos.map((p) => (
              <tr key={p.id} className="border-t border-[#eee]">
                <td className="px-4 py-3 font-bold">{p.code}</td>
                <td className="px-4 py-3">{p.discountType === "percentage" ? `${Number(p.discountValue)}%` : `৳${Number(p.discountValue)}`}</td>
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
