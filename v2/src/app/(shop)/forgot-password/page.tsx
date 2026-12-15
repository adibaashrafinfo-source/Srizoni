"use client";
import { useState } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    setError("");
    const res = await fetch("/api/account/forgot", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setState("idle");
      return setError(data.error ?? "Something went wrong. Try again.");
    }
    setState("sent");
  }

  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-8">
      <h1 className="text-[22px] font-extrabold text-srizoni-navy">Forgot your password?</h1>
      {state === "sent" ? (
        <p className="mt-4 text-[14px] leading-6">If an account exists for <b>{email}</b>, we have emailed a link to choose a new password. It works once and expires in an hour. Check your spam folder too.</p>
      ) : (
        <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
          <p className="text-[13px] text-srizoni-muted">Enter your account email and we will send you a reset link.</p>
          <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required className="w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy" /></label>
          {error ? <p role="alert" className="text-[13px] font-medium text-[#c0262d]">{error}</p> : null}
          <button disabled={state === "busy" || !email} className="w-full rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{state === "busy" ? "Sending…" : "Send reset link"}</button>
        </form>
      )}
      <p className="mt-4 text-center text-[13px]"><Link href="/signin">Back to sign in</Link></p>
    </div>
  );
}
