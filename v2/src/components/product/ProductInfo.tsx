"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronDown, ChevronRight, Lock, MapPin, ShieldCheck, Share2, Trophy, Truck, Undo2, Wallet } from "lucide-react";
import RatingStars from "@/components/ui/RatingStars";
import VariantSelector from "@/components/product/VariantSelector";
import QuantitySelector from "@/components/product/QuantitySelector";
import CountdownTimer from "@/components/deals/CountdownTimer";
import { formatPrice, formatSold } from "@/lib/utils";
import { FREE_SHIPPING_OVER, SHIPPING_FEE } from "@/lib/pricing";
import { useCart } from "@/store/cartStore";
import { useToast } from "@/store/toastStore";
import type { ProductDetail } from "@/types";

/** The buying panel: deal banner, delivery promise, price, the "unmissable deal" box with options, one big Add to Cart button, delivery and guarantees. */
export default function ProductInfo({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const show = useToast((s) => s.show);
  const types = useMemo(() => Array.from(new Set(product.variants.map((v) => v.type))), [product.variants]);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [qty, setQty] = useState(1);
  // Delivery dates depend on "today", so they are filled in after mount (keeps server and browser HTML identical).
  const [eta, setEta] = useState<[string, string] | null>(null);
  useEffect(() => {
    const f = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }); };
    setEta([`${f(2)} – ${f(3)}`, `${f(3)} – ${f(5)}`]);
  }, []);

  const chosen = types.map((t) => product.variants.find((v) => v.id === selected[t])).filter((v): v is NonNullable<typeof v> => Boolean(v));
  const adjustment = chosen.reduce((n, v) => n + v.priceAdjustment, 0);
  const unit = product.price + adjustment;
  const unitOriginal = product.originalPrice + adjustment;
  const stock = chosen.length ? Math.min(product.stock, ...chosen.map((v) => v.stock)) : product.stock;
  const missing = types.filter((t) => !selected[t]);
  const saving = Math.round(unitOriginal - unit);
  const percent = unitOriginal > unit ? Math.round((saving / unitOriginal) * 100) : 0;

  function addToCart(goCart: boolean) {
    if (missing.length) {
      show(`Please choose ${missing.join(" and ")}`, "error");
      document.getElementById("deal-box")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return false;
    }
    if (stock <= 0) {
      show("This item is out of stock", "error");
      return false;
    }
    add(
      { productId: product.id, slug: product.slug, title: product.title, image: product.image, price: unit, originalPrice: unitOriginal, variant: chosen.map((v) => v.value).join(" / ") || undefined, variantIds: chosen.map((v) => v.id) },
      qty,
    );
    show("Added to cart");
    if (goCart) router.push("/cart");
    return true;
  }

  async function share() {
    const url = window.location.href;
    try {
      // Inside the Srizoni Android app the WebView has no Web Share, so use the app's own share sheet (Capacitor).
      const native = (window as unknown as { Capacitor?: { Plugins?: { Share?: { share: (o: { title: string; url: string }) => Promise<unknown> } } } }).Capacitor?.Plugins?.Share;
      if (native) await native.share({ title: product.title, url });
      else if (navigator.share) await navigator.share({ title: product.title, url });
      else { await navigator.clipboard.writeText(url); show("Link copied"); }
    } catch { /* the person closed the share sheet */ }
  }

  const row = "flex w-full items-center justify-between gap-3 py-3 text-left text-[14px] font-semibold text-srizoni-ink";
  return (
    <div className="space-y-4">
      {/* Deal banner */}
      <div className="flex flex-wrap items-stretch overflow-hidden rounded-md text-[12px] font-bold text-white">
        <span className="bg-srizoni-pink px-3 py-1.5 uppercase tracking-wide">{product.deal ? "Lightning deal" : "Srizoni deal"}</span>
        <span className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-0.5 bg-srizoni-green px-3 py-1.5"><span className="flex items-center gap-1"><Check size={13} aria-hidden="true" /> FREE SHIPPING over {formatPrice(FREE_SHIPPING_OVER)}</span><span className="flex items-center gap-1"><Check size={13} aria-hidden="true" /> 7-day returns</span></span>
      </div>

      <p className="flex items-center gap-1.5 text-[13px] font-bold text-srizoni-green"><Truck size={16} aria-hidden="true" /> Fastest delivery: 2–3 DAYS in Dhaka{eta ? <span className="font-semibold text-srizoni-muted">· {eta[0]}</span> : null}</p>
      {product.dhakaOnly ? <p className="rounded-md bg-srizoni-orange/10 px-3 py-2 text-[13px] font-bold text-srizoni-orange">Delivered inside Dhaka city only. This item cannot be sent to other areas.</p> : null}

      <div className="flex items-start gap-3">
        <h1 className="flex-1 text-[17px] font-semibold leading-snug text-srizoni-ink md:text-[19px]">{product.title}</h1>
        <button type="button" onClick={share} aria-label="Share this product" className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-srizoni-navy hover:bg-srizoni-bg"><Share2 size={18} /></button>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
        <span className="flex items-center gap-1.5"><RatingStars rating={product.rating} size="md" /><b>{product.rating.toFixed(1)}</b></span>
        <a href="#reviews" className="text-srizoni-muted underline">{product.reviewCount} {product.reviewCount === 1 ? "review" : "reviews"}</a>
        {product.soldCount ? <span className="text-srizoni-muted">{formatSold(product.soldCount)} sold</span> : null}
      </div>
      {product.rank ? <p className="inline-flex items-center gap-1.5 rounded-md border border-srizoni-orange/50 bg-srizoni-orange/[0.04] px-2.5 py-1 text-[12px] font-extrabold text-srizoni-orange"><Trophy size={13} aria-hidden="true" /> #{product.rank.position} BEST-SELLING ITEM in {product.rank.categoryName}</p> : null}

      {/* Price */}
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-[34px] font-extrabold leading-none text-srizoni-orange">{formatPrice(unit)}</span>
          {saving > 0 ? <span className="text-[13px] text-srizoni-muted">Compare at <s>{formatPrice(unitOriginal)}</s></span> : null}
          {percent > 0 ? <span className="rounded bg-srizoni-pink/10 px-1.5 py-0.5 text-[12px] font-extrabold text-srizoni-pink">{percent}% OFF</span> : null}
        </div>
        <p className="mt-1 text-[12px] text-srizoni-muted">Pay with bKash, Nagad or cash on delivery</p>
        {product.deal ? (
          <div className="mt-2 flex items-center gap-2 text-[12px] font-semibold text-srizoni-orange">
            <span>Lightning deal ends in</span><CountdownTimer endTime={product.deal.endTime} /><span className="text-srizoni-muted">· {product.deal.remaining} left at this price</span>
          </div>
        ) : null}
        <p className="mt-2 inline-flex items-center gap-1.5 rounded bg-srizoni-green/10 px-2 py-1 text-[12px] font-bold text-srizoni-green"><ShieldCheck size={14} aria-hidden="true" /> Price adjustment within 30 days</p>
      </div>

      {/* Options */}
      <div id="deal-box" className="rounded-xl border-2 border-srizoni-orange p-3.5">
        <p className="mb-2 text-[12px] font-extrabold uppercase tracking-wide text-srizoni-orange">Unmissable deal</p>
        {product.variants.length ? <div className="mb-3"><VariantSelector variants={product.variants} selected={selected} onSelect={(t, id) => setSelected((s) => ({ ...s, [t]: id }))} /></div> : null}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[13px] font-bold">Qty</span>
          <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, Math.min(stock, 99))} />
          <span className={`text-[12px] font-semibold ${stock > 0 ? (stock <= 10 ? "text-srizoni-orange" : "text-srizoni-green") : "text-[#c0262d]"}`}>{stock > 0 ? (stock <= 10 ? `Only ${stock} left` : "In stock") : "Out of stock"}</span>
        </div>
      </div>

      <div className="space-y-2">
        <button onClick={() => addToCart(false)} disabled={stock <= 0} className="block w-full rounded-full bg-srizoni-orange px-6 py-3 text-center text-white hover:bg-srizoni-orange-dark disabled:opacity-50">
          <span className="block text-[17px] font-extrabold leading-tight">Add to Cart</span>
          <span className="block text-[12px] font-semibold text-white/95">{percent > 0 ? `${percent}% off now · ` : ""}Fastest delivery in 2–3 days</span>
        </button>
        <button onClick={() => addToCart(true)} disabled={stock <= 0} className="block w-full rounded-full border-2 border-srizoni-ink py-2.5 text-[14px] font-extrabold text-srizoni-ink hover:bg-srizoni-bg disabled:opacity-50">Buy Now</button>
      </div>

      {/* Delivery */}
      <section aria-label="Delivery" className="space-y-2">
        <h2 className="flex items-center gap-1.5 text-[14px] font-extrabold text-srizoni-green"><Truck size={16} aria-hidden="true" /> Free shipping over {formatPrice(FREE_SHIPPING_OVER)} <ChevronRight size={14} aria-hidden="true" /></h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-[#e5e7eb] p-3 text-[12px] leading-relaxed"><b className="block text-[13px]">Inside Dhaka</b>Delivery in <b>2–3 days</b>{eta ? ` (${eta[0]})` : ""}<br />Fee: {formatPrice(SHIPPING_FEE)}, or <b className="text-srizoni-green">FREE</b> over {formatPrice(FREE_SHIPPING_OVER)}</div>
          <div className="rounded-lg border border-[#e5e7eb] p-3 text-[12px] leading-relaxed"><b className="block text-[13px]">Outside Dhaka</b>Delivery in <b>3–5 days</b>{eta ? ` (${eta[1]})` : ""}<br />Fee: {formatPrice(SHIPPING_FEE)}, or <b className="text-srizoni-green">FREE</b> over {formatPrice(FREE_SHIPPING_OVER)}</div>
        </div>
        <p className="flex items-center gap-1.5 text-[12px] text-srizoni-muted"><MapPin size={13} aria-hidden="true" /> Delivered by courier to your door anywhere in Bangladesh</p>
      </section>

      {/* Guarantees */}
      <div className="divide-y divide-[#eee] border-y border-[#eee]">
        <details className="group"><summary className={`${row} cursor-pointer list-none`}><span className="flex items-center gap-2"><Lock size={16} className="text-srizoni-green" aria-hidden="true" /> Safe payments · Secure privacy</span><ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" /></summary><p className="pb-3 text-[13px] text-srizoni-muted">Pay by bKash, Nagad or cash on delivery. Wallet payments are checked by our team before your order ships. We never sell your details and sellers see only what they need to deliver.</p></details>
        <details className="group"><summary className={`${row} cursor-pointer list-none`}><span className="flex items-center gap-2"><ShieldCheck size={16} className="text-srizoni-green" aria-hidden="true" /> Order guarantee</span><ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" /></summary><p className="pb-3 text-[13px] text-srizoni-muted">If the item is damaged, wrong or not as described you can return it within 7 days of delivery. The seller reviews your request and Srizoni steps in if you disagree.</p></details>
      </div>
      <ul className="flex flex-wrap gap-1.5 text-[11px] font-bold">
        {[["Free returns", Undo2], ["Price adjustment 30 days", ShieldCheck], ["Return if damaged", Undo2], ["Cash on delivery", Wallet]].map(([label, Icon]) => {
          const I = Icon as typeof Undo2;
          return <li key={label as string} className="inline-flex items-center gap-1 rounded bg-srizoni-green px-2 py-1 text-white"><I size={12} aria-hidden="true" />{label as string}</li>;
        })}
      </ul>

      <div className="fixed inset-x-0 bottom-0 z-50 flex items-center gap-3 border-t border-[#e5e5e5] bg-white px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] md:hidden">
        <div className="min-w-0 leading-tight"><div className="text-lg font-extrabold text-srizoni-orange">{formatPrice(unit)}</div>{saving > 0 ? <div className="text-[11px] text-srizoni-muted line-through">{formatPrice(unitOriginal)}</div> : null}</div>
        <button onClick={() => addToCart(false)} disabled={stock <= 0} className="ml-auto rounded-full border-2 border-srizoni-orange px-4 py-2 text-[13px] font-bold text-srizoni-orange disabled:opacity-50">Add</button>
        <button onClick={() => addToCart(true)} disabled={stock <= 0} className="rounded-full bg-srizoni-orange px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50">Buy</button>
      </div>
    </div>
  );
}
