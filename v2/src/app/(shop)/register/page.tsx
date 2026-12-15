"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useToast } from "@/store/toastStore";

export default function RegisterPage() {
  const router = useRouter();
  const show = useToast((s) => s.show);
  const [f, setF] = useState({ name: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((p) => ({ ...p, [k]: e.target.value }));
  const field = "w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/auth/register", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(f) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setBusy(false);
      return setError(data.error ?? "Could not create the account");
    }
    await signIn("credentials", { identifier: f.email, password: f.password, redirect: false });
    setBusy(false);
    show("Account created. Welcome to Srizoni!");
    router.push("/");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-8">
      <h1 className="text-[22px] font-extrabold text-srizoni-navy">Create your account</h1>
      <form onSubmit={submit} className="mt-5 space-y-3" noValidate>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Full name</span><input className={field} value={f.name} onChange={set("name")} autoComplete="name" required /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Email</span><input className={field} type="email" value={f.email} onChange={set("email")} autoComplete="email" required /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Mobile (optional)</span><input className={field} value={f.phone} onChange={set("phone")} inputMode="tel" placeholder="01XXXXXXXXX" /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Password (8+ characters)</span><input className={field} type="password" value={f.password} onChange={set("password")} autoComplete="new-password" required /></label>
        {error ? <p role="alert" className="text-[13px] font-medium text-[#c0262d]">{error}</p> : null}
        <button disabled={busy} className="w-full rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{busy ? "Creating…" : "Create account"}</button>
      </form>
      <p className="mt-4 text-center text-[13px] text-srizoni-muted">Already have an account? <Link href="/signin" className="font-semibold">Sign in</Link></p>
    </div>
  );
}
