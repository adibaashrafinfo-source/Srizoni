import { BD_REVIEWERS, CATEGORIES, PRODUCTS, REVIEW_TEXTS, SELLERS } from "../../../prisma/data/catalog";
import { slugify } from "@/lib/slug";
import { getProductImage } from "@/lib/productImage";
import { discountPercent } from "@/lib/utils";
import type { CategoryData, DealData, ProductCardData, ProductDetail, ReviewData } from "@/types";
import type { ProductQuery } from "@/lib/products";

/** The seed catalogue, built once in memory. Mirrors prisma/seed.ts so the preview looks like the seeded site. */
const DAY = 86_400_000;
const BOOT = Date.now();

type Cat = { id: number; name: string; slug: string; icon: string | null; parentId: number | null };
const cats: Cat[] = [];
{
  let id = 1;
  for (const c of CATEGORIES) {
    const pid = id++;
    cats.push({ id: pid, name: c.name, slug: c.slug, icon: c.icon, parentId: null });
    for (const s of c.subs) cats.push({ id: id++, name: s, slug: `${c.slug}-${slugify(s)}`, icon: null, parentId: pid });
  }
}
const catBySlug = new Map(cats.map((c) => [c.slug, c]));
const catById = new Map(cats.map((c) => [c.id, c]));

const sellerRating = [4.9, 4.7, 4.8, 4.6, 4.9];
const sellers = SELLERS.map((s, i) => ({ id: i + 1, shopName: s.shop, slug: s.slug, rating: sellerRating[i], totalSales: 0, commissionRate: 3, ownerName: s.name, email: s.email }));

type Rev = ReviewData & { productId: number; at: number };
const reviews: Rev[] = [];

let variantId = 1;
export type DemoProduct = ProductDetail & { sellerId: number; categoryId: number; description: string; featured: boolean; createdAt: number; seq: number };
const products: DemoProduct[] = PRODUCTS.map((def, i) => {
  const slug = slugify(def.title);
  const sub = def.sub !== undefined ? catBySlug.get(`${def.cat}-${slugify(CATEGORIES.find((c) => c.slug === def.cat)!.subs[def.sub])}`) : undefined;
  const cat = sub ?? catBySlug.get(def.cat)!;
  const parent = cat.parentId ? catById.get(cat.parentId)! : null;
  const id = i + 1;
  const n = i % 5 === 4 ? 0 : 2 + (i % 3);
  const ratings: number[] = [];
  for (let k = 0; k < n; k++) {
    const rating = [5, 5, 4, 5, 4, 3][(i + k) % 6];
    ratings.push(rating);
    const at = BOOT - (k + 1) * DAY * (1 + (i % 9));
    reviews.push({ id: reviews.length + 1, productId: id, rating, comment: REVIEW_TEXTS[(i + k) % REVIEW_TEXTS.length], helpfulCount: (i * 7 + k * 3) % 25, createdAt: new Date(at).toISOString(), userName: `${BD_REVIEWERS[(i * 3 + k) % BD_REVIEWERS.length]} ${String.fromCharCode(65 + ((i + k) % 26))}.`, at });
  }
  const breakdown: ProductDetail["ratingBreakdown"] = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const r of ratings) breakdown[r as 1 | 2 | 3 | 4 | 5]++;
  const seller = sellers[def.seller];
  const price = def.price;
  const variants = [
    ...(def.colors ?? []).map((v) => ({ id: variantId++, type: "Color", value: v, priceAdjustment: 0, stock: 15 })),
    ...(def.sizes ?? []).map((v) => ({ id: variantId++, type: "Size", value: v, priceAdjustment: 0, stock: 15 })),
  ];
  const specs = (def.specs ?? [["Brand", seller.shopName], ["Origin", "Imported"], ["Warranty", "7-day return"]]).map(([key, value]) => ({ key, value }));
  const images = [1, 2, 3, 4].map((k) => getProductImage(slug, k));
  return {
    id, seq: i, title: def.title, slug, image: images[0], price, originalPrice: def.was, discount: Math.round(((def.was - price) / def.was) * 100),
    rating: ratings.length ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 100) / 100 : 0, reviewCount: ratings.length,
    badge: def.badge ?? null, soldCount: def.sold, starStore: seller.rating >= 4.8,
    description: `${def.title}. Genuine product sold by a verified Srizoni seller with cash on delivery, bKash and Nagad payment, and 7-day returns.`,
    images, variants, specs, stock: 20 + ((i * 7) % 180),
    category: { name: cat.name, slug: cat.slug, parent: parent ? { name: parent.name, slug: parent.slug } : null },
    seller: { id: seller.id, shopName: seller.shopName, slug: seller.slug, rating: seller.rating, totalSales: 0, itemCount: 0 }, rank: null,
    ratingBreakdown: breakdown, deal: null, sellerId: seller.id, categoryId: cat.id, featured: i % 4 === 0, createdAt: BOOT - (PRODUCTS.length - i) * 3600_000 * 5,
  };
});

const toCard = (p: DemoProduct): ProductCardData => ({ id: p.id, title: p.title, slug: p.slug, image: p.image, price: p.price, originalPrice: p.originalPrice, discount: p.discount, rating: p.rating, reviewCount: p.reviewCount, badge: p.badge, soldCount: p.soldCount, starStore: p.starStore });

const DEALS = [[0, 10, 62], [3, 26, 41], [9, 5, 88], [22, 52, 23], [38, 30, 70], [17, 70, 95]] as const; // product index, hours left, sold of 100

export function demoProducts() { return products; }
export function demoCategoriesAll() { return cats; }
export function demoSellers() { return sellers; }

export function demoProductsBySlugs(slugs: string[]) {
  return slugs.flatMap((s) => products.filter((p) => p.slug === s).map(toCard));
}

export function demoProductOptions() {
  return products.map((p) => ({ slug: p.slug, title: p.title })).sort((a, b) => a.title.localeCompare(b.title));
}

export function demoListProducts(q: ProductQuery) {
  let rows = products.slice();
  if (q.seller) { const sl = sellers.find((x) => x.slug === q.seller); rows = sl ? rows.filter((p) => p.sellerId === sl.id) : []; }
  if (q.category) {
    const c = catBySlug.get(q.category);
    rows = c ? rows.filter((p) => p.categoryId === c.id || catById.get(p.categoryId)?.parentId === c.id) : [];
  }
  if (q.q) { const t = q.q.toLowerCase(); rows = rows.filter((p) => p.title.toLowerCase().includes(t) || p.description.toLowerCase().includes(t)); }
  if (q.minPrice !== undefined) rows = rows.filter((p) => p.price >= q.minPrice!);
  if (q.maxPrice !== undefined) rows = rows.filter((p) => p.price <= q.maxPrice!);
  if (q.minRating) rows = rows.filter((p) => p.rating >= q.minRating!);
  const by: Record<string, (a: DemoProduct, b: DemoProduct) => number> = {
    newest: (a, b) => b.createdAt - a.createdAt,
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    rating: (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
    "best-selling": (a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0),
  };
  rows.sort(by[q.sort ?? ""] ?? ((a, b) => Number(b.featured) - Number(a.featured) || (b.soldCount ?? 0) - (a.soldCount ?? 0) || a.id - b.id));
  const take = Math.min(Math.max(q.take ?? 20, 1), 60);
  return { items: rows.slice(q.skip ?? 0, (q.skip ?? 0) + take).map(toCard), total: rows.length };
}

export function demoTopCategories(): CategoryData[] {
  return cats.filter((c) => !c.parentId).map((c) => ({ id: c.id, name: c.name, slug: c.slug, icon: c.icon }));
}

export function demoCategory(slug: string): { name: string; slug: string; parentSlug: string | null } | null {
  const c = catBySlug.get(slug);
  return c ? { name: c.name, slug: c.slug, parentSlug: c.parentId ? catById.get(c.parentId)!.slug : null } : null;
}

export function demoSubcategories(parentSlug: string): CategoryData[] {
  const parent = catBySlug.get(parentSlug);
  return parent ? cats.filter((c) => c.parentId === parent.id).map((c) => ({ id: c.id, name: c.name, slug: c.slug, icon: c.icon })) : [];
}

export function demoDeals(take = 6): DealData[] {
  return DEALS.slice(0, take).map(([idx, hours, sold]) => {
    const p = products[idx];
    const dealPrice = Math.round(p.price * 0.9);
    return { ...toCard(p), price: dealPrice, discount: discountPercent(dealPrice, p.originalPrice), dealPrice, endTime: new Date(Date.now() + hours * 3600_000).toISOString(), totalStock: 100, soldStock: sold };
  });
}

export function demoProductDetail(slug: string): ProductDetail | null {
  const base = products.find((x) => x.slug === slug);
  if (!base) return null;
  const ahead = products.filter((x) => x.categoryId === base.categoryId && (x.soldCount ?? 0) > (base.soldCount ?? 0)).length;
  const p = { ...base, seller: { ...base.seller, itemCount: products.filter((x) => x.sellerId === base.sellerId).length }, rank: ahead < 10 && (base.soldCount ?? 0) > 0 ? { position: ahead + 1, categoryName: base.category.name } : null };
  const d = DEALS.find(([idx]) => products[idx].id === p.id);
  if (!d) return p;
  const dealPrice = Math.round(p.price * 0.9);
  return { ...p, price: dealPrice, discount: discountPercent(dealPrice, p.originalPrice), deal: { dealPrice, endTime: new Date(Date.now() + d[1] * 3600_000).toISOString(), remaining: 100 - d[2] } };
}

export function demoRelated(productId: number, take = 5): ProductCardData[] {
  const base = products.find((p) => p.id === productId);
  const same = products.filter((p) => p.id !== productId && p.categoryId === base?.categoryId).sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0)).slice(0, take);
  const more = products.filter((p) => p.id !== productId && !same.includes(p)).sort((a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0)).slice(0, take - same.length);
  return [...same, ...more].map(toCard);
}

export function demoReviews(productId: number, skip = 0, take = 10, q: { stars?: number; sort?: string } = {}): ReviewData[] {
  const order: Record<string, (a: Rev, b: Rev) => number> = {
    highest: (a, b) => b.rating - a.rating || b.at - a.at,
    lowest: (a, b) => a.rating - b.rating || b.at - a.at,
    helpful: (a, b) => b.helpfulCount - a.helpfulCount || b.at - a.at,
  };
  return reviews.filter((r) => r.productId === productId && (!q.stars || r.rating === q.stars)).sort(order[q.sort ?? ""] ?? ((a, b) => b.at - a.at)).slice(skip, skip + take).map(({ productId: _p, at: _a, ...r }) => r);
}

export function demoSuggestCategories(q: string) {
  const t = q.toLowerCase();
  return cats.filter((c) => c.name.toLowerCase().includes(t)).slice(0, 3).map((c) => ({ name: c.name, slug: c.slug }));
}
