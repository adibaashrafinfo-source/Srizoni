/** A seller-page photo filling its box, with a small file for phones (made by scripts/ai_sell_images.py). */
export default function SellPhoto({ name, alt, sizes, tall = false }: { name: string; alt: string; sizes: string; tall?: boolean }) {
  const base = `/images/sell/${name}`;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img sizes={sizes} srcSet={`${base}-640.webp ${tall ? 400 : 640}w, ${base}.webp ${tall ? 720 : 1200}w`} src={`${base}.webp`} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
  );
}
