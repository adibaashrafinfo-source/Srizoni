"use client";
import ProductImage from "@/components/ui/ProductImage";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import WishlistButton from "@/components/product/WishlistButton";
import RatingStars from "@/components/ui/RatingStars";
import PriceDisplay from "@/components/ui/PriceDisplay";
import { formatSold } from "@/lib/utils";
import { useCart } from "@/store/cartStore";
import { useToast } from "@/store/toastStore";
import type { ProductCardData } from "@/types";

export default function ProductCard({ product }: { product: ProductCardData }) {
  const add = useCart((s) => s.add);
  const show = useToast((s) => s.show);

  const addToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    add({ productId: product.id, slug: product.slug, title: product.title, image: product.image, price: product.price, originalPrice: product.originalPrice });
    show("Added to cart");
  };

  return (
    <article className="group relative overflow-hidden rounded-xl border border-[#eee] bg-white transition hover:-translate-y-0.5 hover:shadow-lg">
      <Link href={`/product/${product.slug}`} className="block text-srizoni-ink hover:text-srizoni-ink">
        <div className="relative aspect-square bg-srizoni-bg">
          <ProductImage src={product.image} alt={product.title} sizes="(min-width:1024px) 20vw, (min-width:640px) 33vw, 50vw" className="object-cover" />
          {product.badge ? <span className="absolute left-2 top-2 rounded-md bg-srizoni-orange px-2 py-0.5 text-[11px] font-bold text-white">{product.badge}</span> : null}
        </div>
        <div className="space-y-1.5 p-3">
          <h3 className="line-clamp-2 min-h-[2.5rem] text-[12px] leading-5">{product.title}</h3>
          <PriceDisplay price={product.price} originalPrice={product.originalPrice} />
          <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-srizoni-faint">
            {product.soldCount ? <span>{formatSold(product.soldCount)} sold</span> : null}
            <RatingStars rating={product.rating} />
          </div>
          {product.starStore ? <span className="inline-block rounded bg-srizoni-green/10 px-1.5 py-0.5 text-[10px] font-bold text-srizoni-green">5 Star Store</span> : null}
        </div>
      </Link>
      <WishlistButton product={product} className="absolute right-2 top-2" />
      <button onClick={addToCart} aria-label={`Add ${product.title} to cart`} className="absolute bottom-3 right-3 grid h-9 w-9 place-items-center rounded-full bg-srizoni-orange text-white opacity-100 shadow-md transition hover:bg-srizoni-orange-dark md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100">
        <ShoppingCart size={16} />
      </button>
    </article>
  );
}
