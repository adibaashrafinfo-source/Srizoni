"use client";
import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { X } from "lucide-react";
import QuantitySelector from "@/components/product/QuantitySelector";
import PriceDisplay from "@/components/ui/PriceDisplay";
import { useT } from "@/components/layout/useT";
import { useCart, type CartLine } from "@/store/cartStore";

export default function CartItem({ line }: { line: CartLine }) {
  const t = useT();
  const { setQuantity, remove } = useCart();
  return (
    <article className="flex gap-4 rounded-xl border border-[#eee] bg-white p-4">
      <Link href={`/product/${line.slug}`} className="relative h-[100px] w-[100px] shrink-0 overflow-hidden rounded-lg bg-srizoni-bg">
        <ProductImage src={line.image} alt={line.title} sizes="100px" className="object-cover" />
      </Link>
      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link href={`/product/${line.slug}`} className="line-clamp-2 text-[14px] font-semibold text-srizoni-ink hover:text-srizoni-navy">{line.title}</Link>
            {line.variant ? <span className="mt-1 inline-block rounded-full bg-srizoni-bg px-2.5 py-0.5 text-[11px] font-semibold text-srizoni-muted">{line.variant}</span> : null}
          </div>
          <button onClick={() => remove(line.key)} aria-label={t("Remove {title}", { title: line.title })} className="shrink-0 rounded-full p-1 text-srizoni-faint hover:bg-srizoni-bg hover:text-[#c0262d]"><X size={18} /></button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <QuantitySelector value={line.quantity} onChange={(n) => setQuantity(line.key, n)} />
          <PriceDisplay price={line.price * line.quantity} originalPrice={line.originalPrice > line.price ? line.originalPrice * line.quantity : undefined} />
        </div>
      </div>
    </article>
  );
}
