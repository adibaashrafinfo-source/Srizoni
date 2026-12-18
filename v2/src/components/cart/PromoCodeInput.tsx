"use client";
import { useState } from "react";
import { useT } from "@/components/layout/useT";
import { useToast } from "@/store/toastStore";

export default function PromoCodeInput({ subtotal, applied, onApply, onClear }: { subtotal: number; applied: { code: string; discount: number } | null; onApply: (p: { code: string; discount: number }) => void; onClear: () => void }) {
  const t = useT();
  const show = useToast((s) => s.show);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function apply(e: React.FormEvent) {
    e.preventDefault();
    if (!code.trim()) return;
    setBusy(true);
    const res = await fetch("/api/cart/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code, subtotal }) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string; discount?: number };
    if (!res.ok || data.code === undefined || data.discount === undefined) return show(data.error ?? t("Could not apply code"), "error");
    onApply({ code: data.code, discount: data.discount });
    show(t("Promo {code} applied", { code: data.code }));
    setCode("");
  }

  if (applied) {
    return (
      <div className="flex items-center justify-between rounded-lg bg-srizoni-green/10 px-3 py-2 text-[13px] font-semibold text-srizoni-green">
        <span>{t("{code} applied", { code: applied.code })}</span>
        <button onClick={onClear} className="text-[12px] underline">{t("Remove")}</button>
      </div>
    );
  }
  return (
    <form onSubmit={apply} className="flex gap-2">
      <input value={code} onChange={(e) => setCode(e.target.value)} aria-label={t("Promo code")} placeholder={t("Promo code")} className="min-w-0 flex-1 rounded-lg border border-[#ddd] px-3 py-2 text-sm uppercase outline-none focus:border-srizoni-navy" />
      <button disabled={busy} className="rounded-lg bg-srizoni-navy px-4 py-2 text-sm font-bold text-white hover:bg-srizoni-navy-dark disabled:opacity-60">{busy ? "…" : t("Apply")}</button>
    </form>
  );
}
