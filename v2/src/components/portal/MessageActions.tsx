"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

export default function MessageActions({ id, handled }: { id: number; handled: boolean }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true);
    const res = await fetch(`/api/admin/messages/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ handled: !handled }) });
    setBusy(false);
    if (!res.ok) return show("Update failed", "error");
    router.refresh();
  }
  return <button disabled={busy} onClick={toggle} className="inline-flex h-9 items-center rounded-xl border border-dash-line px-3 text-[13px] font-semibold hover:bg-dash-subtle disabled:opacity-50 max-md:h-11">{handled ? "Mark unread" : "Mark handled"}</button>;
}
