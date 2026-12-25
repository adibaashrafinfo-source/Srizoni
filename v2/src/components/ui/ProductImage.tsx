import Image, { type ImageProps } from "next/image";

const PHOTO = /^\/images\/products\/([^/]+\.webp)$/;

/**
 * A product picture that fills its box. The built-in photos also exist 200 and 450 pixels wide
 * (scripts/product_image_sizes.py), so the browser takes the smallest one that is sharp enough for `sizes`.
 * Seller uploads and drawings have one size and go straight through.
 */
export default function ProductImage({ src, alt, sizes, className = "", style, priority = false }: Pick<ImageProps, "alt" | "className" | "style" | "priority"> & { src: string; sizes: string }) {
  const name = PHOTO.exec(src)?.[1];
  if (!name) return <Image src={src} alt={alt} fill sizes={sizes} className={className} style={style} priority={priority} unoptimized />;
  const dir = "/images/products";
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      sizes={sizes}
      srcSet={`${dir}/w200/${name} 200w, ${dir}/w450/${name} 450w, ${src} 900w`}
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      decoding="async"
      className={`absolute inset-0 h-full w-full ${className}`}
      style={style}
    />
  );
}
