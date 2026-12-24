"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

export default function ProductToggle({ id, active }: { id: number; active: boolean }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const res = await fetch(`/api/seller/products/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ isActive: !active }) });
    setBusy(false);
    if (!res.ok) return show("Could not update the product", "error");
    router.refresh();
  }
  return <button onClick={toggle} disabled={busy} className={`whitespace-nowrap rounded-full px-3 py-1 text-[12px] font-bold max-md:py-2.5 ${active ? "bg-dash-success-soft text-dash-success" : "bg-dash-subtle text-dash-muted"}`}>{active ? "Live — hide" : "Hidden — show"}</button>;
}
