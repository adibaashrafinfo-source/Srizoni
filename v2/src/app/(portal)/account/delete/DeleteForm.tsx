"use client";
import { useState } from "react";
import { signOut } from "next-auth/react";

const field = "w-full rounded-lg border border-[#ddd] px-3 py-2 text-[14px] outline-none focus:border-srizoni-navy";

export default function DeleteForm({ needsPassword }: { needsPassword: boolean }) {
  const [secret, setSecret] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const res = await fetch("/api/account/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...(needsPassword ? { password: secret } : { email: secret }), confirm }) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) { setBusy(false); return setError(data.error ?? "Could not delete the account."); }
    await signOut({ callbackUrl: "/delete-account?done=1" });
  }
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">{needsPassword ? "Your password" : "Type your account email"}</span><input className={field} type={needsPassword ? "password" : "email"} value={secret} onChange={(e) => setSecret(e.target.value)} autoComplete={needsPassword ? "current-password" : "off"} required /></label>
      <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Type DELETE to confirm</span><input className={field} value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" required /></label>
      {error ? <p className="text-[13px] font-semibold text-srizoni-pink" role="alert">{error}</p> : null}
      <button disabled={busy || confirm !== "DELETE" || !secret} className="rounded-full bg-srizoni-pink px-6 py-2.5 text-[14px] font-bold text-white disabled:opacity-50">{busy ? "Deleting…" : "Delete my account"}</button>
    </form>
  );
}
