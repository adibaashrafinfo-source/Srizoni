import type { MetadataRoute } from "next";
import { db } from "@/lib/db";
import { GUIDES } from "@/lib/guides";
import { INFO_GROUPS } from "@/lib/info-links";
import { abs, catalogueIsReal, categoryPath } from "@/lib/seo";

export const dynamic = "force-dynamic";

// One sitemap holds 50,000 addresses; split it with generateSitemaps() before the catalogue gets near that.
const MAX_PRODUCTS = 45_000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages = ["/", ...INFO_GROUPS.flatMap((g) => g.links.map((l) => l.href)), "/safety", "/purchase-protection"].map((p): MetadataRoute.Sitemap[number] => ({ url: abs(p) }));
  pages.push(...GUIDES.map((g) => ({ url: abs(`/guides/${g.slug}`), lastModified: g.updated })));
  if (!catalogueIsReal) return pages;
  const listed = { isActive: true, seller: { status: "approved" as const } };
  const [categories, products] = await Promise.all([
    db.category.findMany({ where: { isActive: true, OR: [{ products: { some: listed } }, { children: { some: { products: { some: listed } } } }] }, select: { slug: true }, orderBy: { id: "asc" } }),
    db.product.findMany({ where: listed, select: { slug: true, updatedAt: true }, orderBy: { id: "desc" }, take: MAX_PRODUCTS }),
  ]);
  return [
    ...pages,
    ...categories.map((c) => ({ url: abs(categoryPath(c.slug)) })),
    ...products.map((p) => ({ url: abs(`/product/${p.slug}`), lastModified: p.updatedAt })),
  ];
}
