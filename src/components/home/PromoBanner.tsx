import Link from "next/link";

/**
 * One-line promo strip between the hero and the flash deals — UI-5.
 * Text and link come from the storefront editor (site settings home.banner.*).
 * Empty text hides the strip entirely.
 */
export default function PromoBanner({ text, href }: { text: string; href: string }) {
  if (!text) return null;

  return (
    <section className="home-banner" aria-label="Promotion">
      <Link href={href || "/"} className="home-banner__link">
        {text}
      </Link>
    </section>
  );
}
