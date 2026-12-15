"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ResetInner() {
  const token = useSearchParams().get("token") ?? "";
  const [password, setPassword] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "done">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    setError("");
    const res = await fetch("/api/account/reset", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, password }) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) {
      setState("idle");
      return setError(data.error ?? "Something went wrong. Try again.");
    }
    setState("done");
  }

  if (!token) return <p className="mt-4 text-[14px]">This reset link is not valid. <Link href="/forgot-password">Request a new one</Link>.</p>;
  if (state === "done") return <p className="mt-4 text-[14px]">Your password was changed. <Link href="/signin" className="font-semibold">Sign in</Link> with the new one.</p>;
  return (
    <form onSubmit={submit} className="mt-4 space-y-3" noValidate>
      <label className="block"><span className="mb-1 block text-xs font-semibold text-srizoni-muted">New password (8+ characters)</span><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" required className="w-full rounded-lg border border-[#ddd] px-3 py-2.5 text-sm outline-none focus:border-srizoni-navy" /></label>
      {error ? <p role="alert" className="text-[13px] font-medium text-[#c0262d]">{error} {error.includes("invalid") ? <Link href="/forgot-password" className="underline">Request a new link</Link> : null}</p> : null}
      <button disabled={state === "busy" || password.length < 8} className="w-full rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-60">{state === "busy" ? "Saving…" : "Set new password"}</button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="mx-auto max-w-md rounded-2xl bg-white p-8">
      <h1 className="text-[22px] font-extrabold text-srizoni-navy">Choose a new password</h1>
      <Suspense fallback={null}><ResetInner /></Suspense>
    </div>
  );
}
