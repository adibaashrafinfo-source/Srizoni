"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useT } from "@/components/layout/useT";
import { useToast } from "@/store/toastStore";

export default function PaymentForm({ id, sender, reference }: { id: number; sender: string | null; reference: string | null }) {
  const t = useT();
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [s, setS] = useState(sender ?? "");
  const [r, setR] = useState(reference ?? "");
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const res = await fetch(`/api/orders/${id}/payment`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sender: s, reference: r }) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? t("Could not save"), "error");
    show(t("Payment details saved"));
    router.refresh();
  }
  const input = "rounded-lg border border-dash-line px-2 py-1.5 text-[13px]";
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-dash-subtle p-3">
      <span className="text-[12px] font-semibold text-dash-muted">{reference ? t("Wrong details? Fix them:") : t("Add your payment details:")}</span>
      <input aria-label={t("Number you paid from")} value={s} onChange={(e) => setS(e.target.value)} placeholder="01XXXXXXXXX" inputMode="tel" className={input} />
      <input aria-label={t("Transaction ID")} value={r} onChange={(e) => setR(e.target.value)} placeholder="TrxID" maxLength={40} className={`${input} uppercase`} />
      <button disabled={busy || r.trim().length < 6 || s.trim().length < 11} onClick={go} className="rounded-full bg-dash-cta px-3 py-1 text-[12px] font-bold text-dash-on-fill disabled:opacity-50">{t("Save")}</button>
    </div>
  );
}
