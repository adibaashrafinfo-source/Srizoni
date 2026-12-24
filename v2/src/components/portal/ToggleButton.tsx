"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

/** PATCHes `{[field]: !value}` to `endpoint` and refreshes the server page. */
export default function ToggleButton({ endpoint, field, value, onLabel, offLabel }: { endpoint: string; field: string; value: boolean; onLabel: string; offLabel: string }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const res = await fetch(endpoint, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ [field]: !value }) });
    setBusy(false);
    if (!res.ok) return show("Update failed", "error");
    router.refresh();
  }
  return <button onClick={toggle} disabled={busy} className={`whitespace-nowrap rounded-full px-3 py-1 max-md:py-2.5 text-[12px] font-bold disabled:opacity-50 ${value ? "bg-srizoni-green/10 text-srizoni-green" : "bg-dash-subtle text-dash-muted"}`}>{value ? onLabel : offLabel}</button>;
}
