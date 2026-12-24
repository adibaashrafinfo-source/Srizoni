"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

export default function CancelOrderButton({ id }: { id: number }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    const res = await fetch(`/api/orders/${id}/cancel`, { method: "POST" });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string; refund?: boolean };
    if (!res.ok) return show(data.error ?? "Could not cancel the order", "error");
    show(data.refund ? "Order cancelled. We will refund your payment." : "Order cancelled");
    setAsk(false);
    router.refresh();
  }
  if (!ask) return <button type="button" onClick={() => setAsk(true)} className="rounded-full border border-srizoni-pink px-4 py-1.5 text-[13px] font-bold text-dash-danger hover:bg-srizoni-pink hover:text-white">Cancel order</button>;
  return (
    <div role="alertdialog" aria-label="Confirm cancel" className="flex flex-wrap items-center gap-2 rounded-lg bg-dash-subtle p-3 text-[13px]">
      <span className="font-semibold">Cancel this order? This cannot be undone.</span>
      <button type="button" disabled={busy} onClick={go} className="rounded-xl bg-dash-danger px-4 py-1 font-bold text-dash-on-fill disabled:opacity-60">Yes, cancel it</button>
      <button type="button" disabled={busy} onClick={() => setAsk(false)} className="rounded-full border border-dash-line px-4 py-1 font-semibold">Keep order</button>
    </div>
  );
}
