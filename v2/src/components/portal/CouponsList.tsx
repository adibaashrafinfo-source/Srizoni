"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Copy, Gift, Truck, Zap } from "lucide-react";
import { readSpinCoupon, type StoredSpinCoupon } from "@/lib/spin-wheel";

export default function CouponsList() {
  const [c, setC] = useState<StoredSpinCoupon | null>(null);
  const [copied, setCopied] = useState(false);
  useEffect(() => setC(readSpinCoupon()), []);
  async function copy() { if (!c) return; try { await navigator.clipboard.writeText(c.code); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { /* shown on screen */ } }
  return (
    <div className="space-y-3">
      {c ? (
        <section aria-label="Your spin prize" className="flex flex-wrap items-center gap-4 rounded-2xl border-2 border-dashed border-srizoni-orange bg-dash-surface p-5">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-dash-cta text-dash-on-fill"><Gift size={22} aria-hidden="true" /></span>
          <div className="min-w-0 flex-1"><p className="text-[16px] font-extrabold text-dash-ink">{c.label} (spin wheel prize)</p><p className="font-mono text-[15px] font-bold tracking-wider">{c.code}</p><p className="text-[12px] text-dash-muted">Use by {new Date(c.expiresAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" })} · one use · apply it in your cart</p></div>
          <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 rounded-full bg-dash-accent px-4 py-2 text-[13px] font-bold text-dash-on-fill">{copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}{copied ? "Copied" : "Copy code"}</button>
        </section>
      ) : <p className="rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-6 text-sm text-dash-muted">You have no coupon right now. Spin the wheel with the gift button at the bottom-left of the shop to win one.</p>}
      <section className="grid gap-3 sm:grid-cols-2">
        <Link href="/search?sort=best-selling" className="flex items-center gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5 text-dash-ink hover:shadow-dash-sm"><Zap className="text-dash-warning" aria-hidden="true" /><span className="text-[14px] font-semibold">Lightning deals and best sellers</span></Link>
        <div className="flex items-center gap-3 rounded-2xl border border-dash-line shadow-dash-xs bg-dash-surface p-5"><Truck className="text-dash-success" aria-hidden="true" /><span className="text-[14px] font-semibold">Free shipping on orders over ৳1,500</span></div>
      </section>
    </div>
  );
}
