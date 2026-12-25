import type { MetadataRoute } from "next";
import { listProducts, getCategoryMenu } from "@/lib/products";
import { SITE_URL } from "@/lib/site";

export const revalidate = 3600; // rebuilt at most once an hour

const PAGE = 60;
const MAX_PRODUCTS = 5000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const pages: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    ...["/search", "/sell", "/contact", "/privacy", "/terms"].map((p) => ({ url: `${SITE_URL}${p}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.4 })),
  ];

  const menu = await getCategoryMenu().catch(() => []);
  for (const c of menu) {
    pages.push({ url: `${SITE_URL}/search?category=${encodeURIComponent(c.slug)}`, lastModified: now, changeFrequency: "daily", priority: 0.8 });
    for (const s of c.subs ?? []) pages.push({ url: `${SITE_URL}/search?category=${encodeURIComponent(s.slug)}`, lastModified: now, changeFrequency: "daily", priority: 0.7 });
  }

  for (let skip = 0; skip < MAX_PRODUCTS; skip += PAGE) {
    const { items, total } = await listProducts({ sort: "newest", skip, take: PAGE });
    for (const p of items) pages.push({ url: `${SITE_URL}/product/${encodeURIComponent(p.slug)}`, lastModified: now, changeFrequency: "weekly", priority: 0.6 });
    if (skip + PAGE >= total || items.length === 0) break;
  }
  return pages;
}
