"use client";
import { useEffect, useState } from "react";
import { readSpinCoupon } from "@/lib/spin-wheel";
import { useT } from "@/components/layout/useT";
import { useToast } from "@/store/toastStore";

export type AppliedPromo = { code: string; discount: number; freeShipping: boolean };

export default function PromoCodeInput({ subtotal, applied, onApply, onClear }: { subtotal: number; applied: AppliedPromo | null; onApply: (p: AppliedPromo) => void; onClear: () => void }) {
  const t = useT();
  const show = useToast((s) => s.show);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  // A code won on the spin wheel (kept on this device) is offered as a one-tap chip; the server still checks it.
  const [spinCode, setSpinCode] = useState<{ code: string; label: string } | null>(null);
  useEffect(() => setSpinCode(readSpinCoupon()), []);

  async function apply(e: React.FormEvent | null, value = code) {
    e?.preventDefault();
    if (!value.trim()) return;
    setBusy(true);
    const res = await fetch("/api/cart/promo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: value, subtotal }) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string; code?: string; discount?: number; freeShipping?: boolean };
    if (!res.ok || data.code === undefined || data.discount === undefined) return show(data.error ?? t("Could not apply code"), "error");
    onApply({ code: data.code, discount: data.discount, freeShipping: !!data.freeShipping });
    show(t("Promo {code} applied", { code: data.code }));
    setCode("");
  }

  if (applied) {
    return (
      <div className="flex items-center justify-between rounded-lg bg-srizoni-green/10 px-3 py-2 text-[13px] font-semibold text-srizoni-green">
        <span>{t("{code} applied", { code: applied.code })}{applied.freeShipping ? ` · ${t("Free shipping")}` : ""}</span>
        <button onClick={onClear} className="text-[12px] underline">{t("Remove")}</button>
      </div>
    );
  }
  return (
    <div className="space-y-2">
    <form onSubmit={apply} className="flex gap-2">
      <input value={code} onChange={(e) => setCode(e.target.value)} aria-label={t("Promo code")} placeholder={t("Promo code")} className="min-w-0 flex-1 rounded-lg border border-[#ddd] px-3 py-2 text-sm uppercase outline-none focus:border-srizoni-navy" />
      <button disabled={busy} className="rounded-lg bg-srizoni-navy px-4 py-2 text-sm font-bold text-white hover:bg-srizoni-navy-dark disabled:opacity-60">{busy ? "…" : t("Apply")}</button>
    </form>
    {spinCode ? <button type="button" disabled={busy} onClick={() => apply(null, spinCode.code)} className="w-full rounded-lg border border-dashed border-srizoni-orange bg-srizoni-orange/[0.03] px-3 py-2 text-left text-[13px] font-semibold text-srizoni-orange">Use your spin prize: {spinCode.label} <span className="font-mono">({spinCode.code})</span></button> : null}
    </div>
  );
}
