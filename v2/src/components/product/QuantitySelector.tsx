"use client";
import { Minus, Plus } from "lucide-react";

export default function QuantitySelector({ value, onChange, max = 99 }: { value: number; onChange: (n: number) => void; max?: number }) {
  const btn = "grid h-8 w-8 place-items-center text-srizoni-navy hover:bg-srizoni-bg disabled:cursor-not-allowed disabled:text-srizoni-faint";
  return (
    <div className="inline-flex items-center overflow-hidden rounded-full border border-[#ddd] bg-white" role="group" aria-label="Quantity">
      <button type="button" className={btn} onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} aria-label="Decrease quantity"><Minus size={14} /></button>
      <span className="min-w-8 text-center text-sm font-bold" aria-live="polite">{value}</span>
      <button type="button" className={btn} onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label="Increase quantity"><Plus size={14} /></button>
    </div>
  );
}
