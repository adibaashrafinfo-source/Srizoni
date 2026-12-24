"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { useT } from "@/components/layout/useT";
import { useToast } from "@/store/toastStore";

const input = "w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";
const label = "mb-1 block text-xs font-semibold text-dash-muted";

export default function ProfileForms({ name, phone, email, hasPassword }: { name: string; phone: string; email: string; hasPassword: boolean }) {
  const t = useT();
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [p, setP] = useState({ name, phone });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "" });
  const [busy, setBusy] = useState(false);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/account/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(p) });
    setBusy(false);
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(d.error ?? t("Could not save"), "error");
    show(t("Profile saved"));
    router.refresh();
  }
  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await fetch("/api/account/password", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(pw) });
    setBusy(false);
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) return show(d.error ?? t("Could not change password"), "error");
    show(t("Password changed. Please sign in again."));
    await signOut({ callbackUrl: "/signin" });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={saveProfile} className="space-y-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6">
        <h2 className="text-lg font-extrabold text-dash-ink">{t("Profile")}</h2>
        <label className="block"><span className={label}>{t("Email (cannot be changed)")}</span><input className={`${input} bg-srizoni-bg`} value={email} readOnly /></label>
        <label className="block"><span className={label}>{t("Full name")}</span><input className={input} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} required minLength={2} maxLength={100} /></label>
        <label className="block"><span className={label}>{t("Mobile")}</span><input className={input} value={p.phone} onChange={(e) => setP({ ...p, phone: e.target.value })} placeholder="01XXXXXXXXX" inputMode="tel" /></label>
        <button disabled={busy} className="rounded-full bg-srizoni-orange px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{t("Save profile")}</button>
      </form>
      {hasPassword ? (
        <form id="security" onSubmit={changePassword} className="scroll-mt-24 space-y-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6">
          <h2 className="text-lg font-extrabold text-dash-ink">{t("Change password")}</h2>
          <label className="block"><span className={label}>{t("Current password")}</span><input className={input} type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required /></label>
          <label className="block"><span className={label}>{t("New password (8+ characters)")}</span><input className={input} type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required minLength={8} /></label>
          <button disabled={busy} className="rounded-full bg-srizoni-navy px-8 py-2.5 text-sm font-bold text-white hover:bg-srizoni-navy-dark disabled:opacity-60">{t("Change password")}</button>
          <p className="text-[12px] text-dash-muted">{t("You will be signed out everywhere and asked to sign in again.")}</p>
        </form>
      ) : null}
    </div>
  );
}
