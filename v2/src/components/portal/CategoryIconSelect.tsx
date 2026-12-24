"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import CategoryIcon, { CATEGORY_ICON_NAMES } from "@/lib/category-icons";
import { useToast } from "@/store/toastStore";

export default function CategoryIconSelect({ id, value, name }: { id: number; value: string | null; name: string }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [v, setV] = useState(value ?? "");
  async function change(next: string) {
    const prev = v;
    setV(next);
    const res = await fetch(`/api/admin/categories/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ icon: next || null }) });
    if (!res.ok) { setV(prev); return show("Could not change the icon", "error"); }
    show("Icon updated");
    router.refresh();
  }
  return (
    <span className="inline-flex items-center gap-2">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-dash-subtle text-dash-accent"><CategoryIcon name={v} size={16} /></span>
      <select aria-label={`Icon for ${name}`} value={v} onChange={(e) => change(e.target.value)} className="rounded-lg border border-dash-line px-2 py-1 text-[12px]">
        <option value="">Default</option>
        {CATEGORY_ICON_NAMES.map((n) => <option key={n} value={n}>{n}</option>)}
      </select>
    </span>
  );
}
