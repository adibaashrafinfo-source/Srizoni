"use client";
import type { VariantData } from "@/types";

export default function VariantSelector({ variants, selected, onSelect }: { variants: VariantData[]; selected: Record<string, number>; onSelect: (type: string, id: number) => void }) {
  const types = Array.from(new Set(variants.map((v) => v.type)));
  return (
    <div className="space-y-4">
      {types.map((t) => (
        <fieldset key={t}>
          <legend className="mb-2 text-[13px] font-bold text-srizoni-ink">{t}</legend>
          <div className="flex flex-wrap gap-2">
            {variants.filter((v) => v.type === t).map((v) => {
              const on = selected[t] === v.id;
              const out = v.stock <= 0;
              return (
                <button key={v.id} type="button" disabled={out} aria-pressed={on} onClick={() => onSelect(t, v.id)} className={`rounded-full border px-4 py-1.5 text-[13px] font-semibold transition ${on ? "border-srizoni-navy bg-srizoni-navy text-white" : "border-[#ddd] bg-white text-srizoni-ink hover:border-srizoni-navy"} ${out ? "cursor-not-allowed line-through opacity-40" : ""}`}>
                  {v.value}
                </button>
              );
            })}
          </div>
        </fieldset>
      ))}
    </div>
  );
}
