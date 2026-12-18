"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Truck, RotateCcw, Store, Share2, MapPin, Wallet } from "lucide-react";
import RatingStars from "@/components/ui/RatingStars";
import PriceDisplay from "@/components/ui/PriceDisplay";
import VariantSelector from "@/components/product/VariantSelector";
import QuantitySelector from "@/components/product/QuantitySelector";
import CountdownTimer from "@/components/deals/CountdownTimer";
import { formatPrice, formatSold } from "@/lib/utils";
import { useCart } from "@/store/cartStore";
import { useT } from "@/components/layout/useT";
import { useToast } from "@/store/toastStore";
import type { ProductDetail } from "@/types";

export default function ProductInfo({ product }: { product: ProductDetail }) {
  const t = useT();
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

  function addToCart(goCart: boolean) {
    if (missing.length) {
      show(`Please choose ${missing.join(" and ")}`, "error");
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
      if (navigator.share) await navigator.share({ title: product.title, url });
      else { await navigator.clipboard.writeText(url); show("Link copied"); }
    } catch { /* the person closed the share sheet */ }
  }
  const saving = Math.round(unitOriginal - unit);

  return (
    <div className="space-y-4">
      {product.badge ? <span className="inline-block rounded-md bg-srizoni-orange px-2 py-0.5 text-[11px] font-bold text-white">{product.badge}</span> : null}
      <div className="flex items-start gap-3">
        <h1 className="flex-1 text-xl font-bold leading-snug text-srizoni-ink md:text-2xl">{product.title}</h1>
        <button type="button" onClick={share} aria-label="Share this product" className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-[#ddd] text-srizoni-navy hover:bg-srizoni-bg"><Share2 size={16} /></button>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-[13px] text-srizoni-muted">
        <RatingStars rating={product.rating} size="md" />
        <a href="#reviews" className="underline">{product.reviewCount} {t("reviews")}</a>
        {product.soldCount ? <span>{formatSold(product.soldCount)} {t("sold")}</span> : null}
      </div>
      <div className="rounded-xl bg-srizoni-bg p-4">
        <PriceDisplay price={unit} originalPrice={unitOriginal} discount={product.discount} size="lg" />
        {saving > 0 ? <p className="mt-1 text-[12px] font-semibold text-srizoni-green">{t("You save {amount} on this item").replace("{amount}", formatPrice(saving))}</p> : null}
        {product.deal ? (
          <div className="mt-2 flex items-center gap-2 text-[12px] font-semibold text-srizoni-orange">
            <span>⚡ Lightning deal ends in</span>
            <CountdownTimer endTime={product.deal.endTime} />
            <span className="text-srizoni-muted">· {product.deal.remaining} left at this price</span>
          </div>
        ) : null}
      </div>
      {product.variants.length ? <VariantSelector variants={product.variants} selected={selected} onSelect={(t, id) => setSelected((s) => ({ ...s, [t]: id }))} /> : null}
      <div className="flex items-center gap-4">
        <span className="text-[13px] font-bold">{t("Quantity")}</span>
        <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, Math.min(stock, 99))} />
        <span className={`text-[12px] font-semibold ${stock > 0 ? (stock <= 10 ? "text-srizoni-orange" : "text-srizoni-green") : "text-[#c0262d]"}`}>
          {stock > 0 ? (stock <= 10 ? t("Only {n} left").replace("{n}", String(stock)) : t("In stock")) : t("Out of stock")}
        </span>
      </div>
      <div className="flex gap-3">
        <button onClick={() => addToCart(false)} disabled={stock <= 0} className="flex-1 rounded-full border-2 border-srizoni-orange py-3 text-sm font-bold text-srizoni-orange hover:bg-srizoni-orange/10 disabled:opacity-50">{t("Add to Cart")}</button>
        <button onClick={() => addToCart(true)} disabled={stock <= 0} className="flex-1 rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-50">{t("Buy Now")}</button>
      </div>
      <div className="space-y-2 rounded-xl border border-[#eee] p-4 text-[13px]">
        <div className="flex items-start gap-2"><MapPin size={18} className="mt-0.5 shrink-0 text-srizoni-navy" />
          <div><div className="font-bold">{t("Estimated delivery")}</div>
            <div className="text-srizoni-muted">Dhaka: <b className="text-srizoni-ink">{eta ? eta[0] : "2–3 days"}</b> · Outside Dhaka: <b className="text-srizoni-ink">{eta ? eta[1] : "3–5 days"}</b></div></div></div>
        <div className="flex items-start gap-2"><Wallet size={18} className="mt-0.5 shrink-0 text-srizoni-navy" />
          <div><div className="font-bold">{t("Pay your way")}</div>
            <div className="mt-1 flex flex-wrap gap-1.5">{["bKash", "Nagad", "Cash on delivery"].map((m) => <span key={m} className="rounded-md bg-srizoni-bg px-2 py-0.5 text-[11px] font-semibold text-srizoni-navy">{t(m)}</span>)}</div></div></div>
      </div>
      <ul className="grid gap-2 rounded-xl border border-[#eee] p-4 text-[13px] sm:grid-cols-3">
        <li className="flex items-center gap-2"><Truck size={18} className="text-srizoni-green" />{t("Free shipping over ৳1,500")}</li>
        <li className="flex items-center gap-2"><ShieldCheck size={18} className="text-srizoni-green" />{t("Safe payments")}</li>
        <li className="flex items-center gap-2"><RotateCcw size={18} className="text-srizoni-green" />{t("7-day returns")}</li>
      </ul>
      <div className="flex items-center gap-3 rounded-xl border border-[#eee] p-4 text-[13px]">
        <Store size={22} className="text-srizoni-navy" />
        <div>
          <div className="font-bold">{product.seller.shopName}</div>
          <div className="text-srizoni-muted">{product.starStore ? t("5 Star Store") : t("Verified seller")}{product.seller.rating ? ` · ${product.seller.rating.toFixed(1)} rating` : ""}</div>
        </div>
        <Link href={`/search?category=${product.category.slug}`} className="ml-auto text-[12px] font-semibold">More in {product.category.name}</Link>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-50 flex items-center gap-3 border-t border-[#e5e5e5] bg-white px-4 py-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] md:hidden">
        <div className="min-w-0 leading-tight"><div className="text-lg font-extrabold text-srizoni-orange">{formatPrice(unit)}</div>{saving > 0 ? <div className="text-[11px] text-srizoni-faint line-through">{formatPrice(unitOriginal)}</div> : null}</div>
        <button onClick={() => addToCart(false)} disabled={stock <= 0} className="ml-auto rounded-full border-2 border-srizoni-orange px-4 py-2 text-[13px] font-bold text-srizoni-orange disabled:opacity-50">{t("Add")}</button>
        <button onClick={() => addToCart(true)} disabled={stock <= 0} className="rounded-full bg-srizoni-orange px-4 py-2 text-[13px] font-bold text-white disabled:opacity-50">{t("Buy")}</button>
      </div>
    </div>
  );
}
