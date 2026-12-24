"use client";
import { useState } from "react";

const field = "w-full rounded-lg border border-[#ddd] px-3 py-2 text-[14px] outline-none focus:border-srizoni-navy";

// Shared by /contact (shop) and /account/support/contact (dashboard, which may be dark): colours read the dashboard
// variables and fall back to the shop colours where those do not exist.
export default function ContactForm({ initialMessage = "", defaults }: { initialMessage?: string; defaults?: { name?: string; email?: string; phone?: string } }) {
  const [f, setF] = useState({ name: defaults?.name ?? "", email: defaults?.email ?? "", phone: defaults?.phone ?? "", message: initialMessage, website: "" });
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy"); setError("");
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...f, phone: f.phone || undefined }) });
    const data = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) { setState("idle"); return setError(data.error ?? "Could not send. Try again."); }
    setState("sent");
  }
  if (state === "sent") return <p className="rounded-lg bg-[rgb(var(--dash-success-soft,245_245_245))] p-4 font-semibold text-[rgb(var(--dash-success,20_115_58))]" role="status">Thank you. Your message has been sent. We will reply to your email.</p>;
  return (
    <form onSubmit={submit} className="space-y-3">
      <label className="block"><span className="mb-1 block text-xs font-semibold text-[rgb(var(--dash-muted,102_102_102))]">Your name</span><input className={field} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} required /></label>
      <label className="block"><span className="mb-1 block text-xs font-semibold text-[rgb(var(--dash-muted,102_102_102))]">Email</span><input type="email" className={field} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} maxLength={191} required /></label>
      <label className="block"><span className="mb-1 block text-xs font-semibold text-[rgb(var(--dash-muted,102_102_102))]">Mobile (optional)</span><input className={field} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} inputMode="tel" placeholder="01XXXXXXXXX" /></label>
      <label className="block"><span className="mb-1 block text-xs font-semibold text-[rgb(var(--dash-muted,102_102_102))]">Message</span><textarea className={field} rows={6} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} maxLength={2000} required /></label>
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px" }}><label>Website<input tabIndex={-1} autoComplete="off" value={f.website} onChange={(e) => setF({ ...f, website: e.target.value })} /></label></div>
      {error ? <p className="text-[13px] font-semibold text-[rgb(var(--dash-danger,208_18_95))]" role="alert">{error}</p> : null}
      <button disabled={state === "busy"} className="rounded-full bg-srizoni-orange px-6 py-2.5 text-[14px] font-bold text-white disabled:opacity-50">{state === "busy" ? "Sending…" : "Send message"}</button>
    </form>
  );
}
