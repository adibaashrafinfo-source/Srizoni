"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { btn } from "@/components/dash/ui";
import { useToast } from "@/store/toastStore";

export default function TestSms() {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [busy, setBusy] = useState(false);
  const [phone, setPhone] = useState("");
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/admin/sms", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ phone }) }).catch(() => null);
    setBusy(false);
    const data = (await res?.json().catch(() => null)) as { error?: string } | null;
    router.refresh();
    if (!res?.ok) return show(data?.error ?? "Not sent", "error");
    show("Test SMS sent");
  }
  return (
    <form onSubmit={send} className="flex flex-wrap items-end gap-2">
      <label className="block text-[13px] font-semibold text-dash-ink">Send a test to<input className="mt-1 h-11 w-full rounded-xl border border-dash-line bg-dash-surface px-3 text-[14px] outline-none focus:border-dash-accent" inputMode="tel" pattern="01[0-9]{9}" title="11 digits, starting with 01" placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
      <button type="submit" disabled={busy} className={btn("secondary")}>Send test SMS</button>
    </form>
  );
}
