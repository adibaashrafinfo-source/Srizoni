"use client";
import { useState } from "react";

const field = "w-full rounded-xl border border-dash-line bg-dash-surface px-3.5 py-3 text-[14px] outline-none focus:border-dash-accent";

/** "Request an item": tell us a product you could not find. It reaches the team through the same inbox as the Contact form. */
export default function ItemRequestForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  const [f, setF] = useState({ item: "", details: "", link: "" });
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy"); setError("");
    const message = `[Item request] ${f.item.trim()}\n\n${f.details.trim()}${f.link.trim() ? `\n\nLink: ${f.link.trim()}` : ""}`;
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, email, phone: phone || undefined, message, website: "" }) });
    const d = (await res.json().catch(() => ({}))) as { error?: string };
    if (!res.ok) { setState("idle"); return setError(d.error ?? "Could not send your request. Try again."); }
    setState("sent");
  }
  if (state === "sent") return <p role="status" className="rounded-2xl bg-srizoni-green/10 p-5 font-semibold text-dash-success">Thank you! We will look for it and email you if a seller can supply it.</p>;
  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block"><span className="mb-1 block text-[13px] font-bold">What are you looking for?</span><input className={field} value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })} maxLength={120} required minLength={3} placeholder="e.g. Stainless steel water bottle, 1 litre" /></label>
      <label className="block"><span className="mb-1 block text-[13px] font-bold">Details</span><textarea className={field} rows={4} value={f.details} onChange={(e) => setF({ ...f, details: e.target.value })} maxLength={1500} required minLength={10} placeholder="Brand, size, colour, how many, your budget…" /></label>
      <label className="block"><span className="mb-1 block text-[13px] font-bold">Link to a similar product (optional)</span><input className={field} value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} maxLength={300} inputMode="url" /></label>
      {error ? <p role="alert" className="text-[13px] font-semibold text-dash-danger">{error}</p> : null}
      <button disabled={state === "busy"} className="rounded-full bg-dash-cta px-8 py-3 text-sm font-extrabold text-dash-on-fill hover:bg-dash-cta-dark disabled:opacity-60">{state === "busy" ? "Sending…" : "Send request"}</button>
    </form>
  );
}
