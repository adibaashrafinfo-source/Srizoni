"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ShieldCheck, Truck, RotateCcw, Store } from "lucide-react";
import RatingStars from "@/components/ui/RatingStars";
import PriceDisplay from "@/components/ui/PriceDisplay";
import VariantSelector from "@/components/product/VariantSelector";
import QuantitySelector from "@/components/product/QuantitySelector";
import CountdownTimer from "@/components/deals/CountdownTimer";
import { formatSold } from "@/lib/utils";
import { useCart } from "@/store/cartStore";
import { useToast } from "@/store/toastStore";
import type { ProductDetail } from "@/types";

export default function ProductInfo({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const show = useToast((s) => s.show);
  const types = useMemo(() => Array.from(new Set(product.variants.map((v) => v.type))), [product.variants]);
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [qty, setQty] = useState(1);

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

  return (
    <div className="space-y-4">
      {product.badge ? <span className="inline-block rounded-md bg-srizoni-orange px-2 py-0.5 text-[11px] font-bold text-white">{product.badge}</span> : null}
      <h1 className="text-xl font-bold leading-snug text-srizoni-ink md:text-2xl">{product.title}</h1>
      <div className="flex flex-wrap items-center gap-3 text-[13px] text-srizoni-muted">
        <RatingStars rating={product.rating} size="md" />
        <a href="#reviews" className="underline">{product.reviewCount} reviews</a>
        {product.soldCount ? <span>{formatSold(product.soldCount)} sold</span> : null}
      </div>
      <div className="rounded-xl bg-srizoni-bg p-4">
        <PriceDisplay price={unit} originalPrice={unitOriginal} discount={product.discount} size="lg" />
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
        <span className="text-[13px] font-bold">Quantity</span>
        <QuantitySelector value={qty} onChange={setQty} max={Math.max(1, Math.min(stock, 99))} />
        <span className={`text-[12px] font-semibold ${stock > 0 ? (stock <= 10 ? "text-srizoni-orange" : "text-srizoni-green") : "text-[#c0262d]"}`}>
          {stock > 0 ? (stock <= 10 ? `Only ${stock} left` : "In stock") : "Out of stock"}
        </span>
      </div>
      <div className="flex gap-3">
        <button onClick={() => addToCart(false)} disabled={stock <= 0} className="flex-1 rounded-full border-2 border-srizoni-orange py-3 text-sm font-bold text-srizoni-orange hover:bg-srizoni-orange/10 disabled:opacity-50">Add to Cart</button>
        <button onClick={() => addToCart(true)} disabled={stock <= 0} className="flex-1 rounded-full bg-srizoni-orange py-3 text-sm font-bold text-white hover:bg-srizoni-orange-dark disabled:opacity-50">Buy Now</button>
      </div>
      <ul className="grid gap-2 rounded-xl border border-[#eee] p-4 text-[13px] sm:grid-cols-3">
        <li className="flex items-center gap-2"><Truck size={18} className="text-srizoni-green" />Free shipping over ৳1,500</li>
        <li className="flex items-center gap-2"><ShieldCheck size={18} className="text-srizoni-green" />Safe payments</li>
        <li className="flex items-center gap-2"><RotateCcw size={18} className="text-srizoni-green" />7-day returns</li>
      </ul>
      <div className="flex items-center gap-3 rounded-xl border border-[#eee] p-4 text-[13px]">
        <Store size={22} className="text-srizoni-navy" />
        <div>
          <div className="font-bold">{product.seller.shopName}</div>
          <div className="text-srizoni-muted">{product.starStore ? "5 Star Store" : "Verified seller"}{product.seller.rating ? ` · ${product.seller.rating.toFixed(1)} rating` : ""}</div>
        </div>
        <Link href={`/search?category=${product.category.slug}`} className="ml-auto text-[12px] font-semibold">More in {product.category.name}</Link>
      </div>
    </div>
  );
}
