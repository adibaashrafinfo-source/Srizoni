import type { Metadata } from "next";
import { isDemo } from "@/lib/demo/mode";
import { FREE_SHIPPING_OVER, SHIPPING_FEE } from "@/lib/pricing";
import { RETURN_WINDOW_DAYS } from "@/lib/returns";
import { supportInfo } from "@/lib/support";
import type { ProductDetail } from "@/types";

/** The one public address. Every canonical link, share image and sitemap entry uses it, whichever host served the page. */
export const SITE_URL = "https://srizoni.com";
export const abs = (path: string) => new URL(path, SITE_URL).toString();

/**
 * With the sample catalogue on (no real database) products, prices and reviews are invented, so search engines
 * are asked not to index them and no Product data is published. Turns itself on with the real database.
 */
export const catalogueIsReal = !isDemo;

const SHARE_IMAGE = "/images/og-srizoni.jpg";

/** Title, description, canonical link and share card for one public page. `title` gets the " | Srizoni" ending unless `fullTitle`. */
export function pageMeta({ title, description, path, image, index = true, fullTitle = false }: { title: string; description: string; path: string; image?: string; index?: boolean; fullTitle?: boolean }): Metadata {
  const shown = fullTitle ? title : `${title} | Srizoni`;
  const images = [image ? { url: image, alt: title } : { url: SHARE_IMAGE, width: 1200, height: 630, alt: "Srizoni.com: smart shopping, better living" }];
  return {
    title: { absolute: shown },
    description,
    alternates: { canonical: path },
    openGraph: { type: "website", siteName: "Srizoni", locale: "en_BD", url: path, title: shown, description, images },
    twitter: { card: "summary_large_image", title: shown, description, images: images.map((i) => i.url) },
    ...(index ? {} : { robots: { index: false, follow: true } }),
  };
}

/** Shortens text at a word, for meta descriptions. */
export function clip(text: string, max = 155): string {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "").replace(/[,.;:–-]+$/, "")}…`;
}

const ORG_ID = `${SITE_URL}/#organization`;

export function organizationLd() {
  const s = supportInfo();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "OnlineStore",
        "@id": ORG_ID,
        name: "Srizoni",
        alternateName: "Srizoni.com",
        url: SITE_URL,
        logo: abs("/logo.webp"),
        description: "Srizoni is a Bangladeshi online marketplace: many independent sellers, one cart and one checkout.",
        areaServed: { "@type": "Country", name: "Bangladesh" },
        ...(s.email || s.phone ? { contactPoint: { "@type": "ContactPoint", contactType: "customer service", ...(s.email ? { email: s.email } : {}), ...(s.phone ? { telephone: s.phone } : {}) } } : {}),
        hasMerchantReturnPolicy: { "@type": "MerchantReturnPolicy", applicableCountry: "BD", returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow", merchantReturnDays: RETURN_WINDOW_DAYS, merchantReturnLink: abs("/returns") },
      },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "Srizoni", url: SITE_URL, inLanguage: "en", publisher: { "@id": ORG_ID } },
    ],
  };
}

export function breadcrumbLd(trail: { name: string; path: string }[]) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: trail.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, item: abs(t.path) })) };
}

export function faqLd(items: { q: string; a: string }[]) {
  return { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: items.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) };
}

export function articleLd(g: { slug: string; title: string; description: string; published: string; updated: string }) {
  return { "@context": "https://schema.org", "@type": "Article", headline: g.title, description: g.description, url: abs(`/guides/${g.slug}`), image: abs(SHARE_IMAGE), datePublished: g.published, dateModified: g.updated, inLanguage: "en", author: { "@type": "Organization", name: "Srizoni team", url: abs("/about") }, publisher: { "@id": ORG_ID, "@type": "Organization", name: "Srizoni", url: SITE_URL } };
}

export const categoryPath = (slug: string) => `/search?category=${encodeURIComponent(slug)}`;

/** The rating comes from the stored reviews themselves (never the product's cached counters), so it always matches what is on the page. */
export function productLd(p: ProductDetail) {
  const votes = Object.values(p.ratingBreakdown).reduce((a, b) => a + b, 0);
  const sum = Object.entries(p.ratingBreakdown).reduce((a, [stars, n]) => a + Number(stars) * n, 0);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.title,
    url: abs(`/product/${p.slug}`),
    image: (p.images.length ? p.images : [p.image]).map(abs),
    description: p.description ?? p.title,
    sku: `SRZ-${String(p.id).padStart(5, "0")}`,
    category: p.category.name,
    additionalProperty: p.specs.map((s) => ({ "@type": "PropertyValue", name: s.key, value: s.value })),
    ...(votes ? { aggregateRating: { "@type": "AggregateRating", ratingValue: Number((sum / votes).toFixed(1)), reviewCount: votes } } : {}),
    offers: {
      "@type": "Offer",
      url: abs(`/product/${p.slug}`),
      priceCurrency: "BDT",
      price: p.price,
      ...(p.deal ? { priceValidUntil: p.deal.endTime.slice(0, 10) } : {}),
      availability: `https://schema.org/${p.stock > 0 ? "InStock" : "OutOfStock"}`,
      seller: { "@type": "Organization", name: p.seller.shopName },
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: p.price >= FREE_SHIPPING_OVER ? 0 : SHIPPING_FEE, currency: "BDT" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "BD" },
      },
    },
  };
}
