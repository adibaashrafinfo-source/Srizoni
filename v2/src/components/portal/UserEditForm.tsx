"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/store/toastStore";

export default function UserEditForm({ id, initial }: { id: number; initial: { name: string; email: string; phone: string } }) {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [f, setF] = useState(initial);
  const [busy, setBusy] = useState(false);
  const field = "w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";
  const lab = "mb-1 block text-xs font-semibold text-dash-muted";
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch(`/api/admin/users/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: f.name, email: f.email, ...(f.phone.trim() ? { phone: f.phone } : {}) }) });
    setBusy(false);
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(data.error ?? "Could not save", "error");
    show("Customer saved");
    router.push(`/admin/users/${id}`);
    router.refresh();
  }
  return (
    <form onSubmit={submit} className="space-y-4 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6">
      <label className="block"><span className={lab}>Full name</span><input className={field} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} required minLength={2} maxLength={100} /></label>
      <label className="block"><span className={lab}>Email</span><input type="email" className={field} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required maxLength={255} /></label>
      <label className="block"><span className={lab}>Mobile (optional)</span><input type="tel" className={field} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} maxLength={20} placeholder="01712345678" /></label>
      <p className="text-[12px] text-dash-muted">The customer signs in with this email. Their password is not changed.</p>
      <div className="flex gap-2">
        <button disabled={busy} className="rounded-full bg-srizoni-orange px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Saving…" : "Save changes"}</button>
        <button type="button" onClick={() => router.back()} className="rounded-full border border-[#ddd] px-6 py-2.5 text-sm font-bold">Cancel</button>
      </div>
    </form>
  );
}
