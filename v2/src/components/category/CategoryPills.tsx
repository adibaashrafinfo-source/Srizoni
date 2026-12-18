"use client";
import { useT } from "@/components/layout/useT";
import type { CategoryData } from "@/types";

export default function CategoryPills({ categories, active, onChange }: { categories: CategoryData[]; active: string | null; onChange: (slug: string | null) => void }) {
  const t = useT();
  const base = "shrink-0 rounded-full px-4 py-2 text-[13px] font-semibold transition border";
  const on = "border-srizoni-navy bg-srizoni-navy text-white";
  const off = "border-[#ddd] bg-white text-srizoni-ink hover:border-srizoni-navy";
  return (
    <div className="no-scrollbar flex gap-2.5 overflow-x-auto py-1 md:justify-center" role="tablist" aria-label="Product categories">
      <button role="tab" aria-selected={active === null} className={`${base} ${active === null ? on : off}`} onClick={() => onChange(null)}>{t("Recommended")}</button>
      {categories.map((c) => (
        <button key={c.id} role="tab" aria-selected={active === c.slug} className={`${base} ${active === c.slug ? on : off}`} onClick={() => onChange(c.slug)}>{c.name}</button>
      ))}
    </div>
  );
}
