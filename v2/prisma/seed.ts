/**
 * Demo data (PRD section 7): 10 categories with sub-categories, 64 products with images, 5 sellers,
 * 6 flash deals, 20+ reviews, 3 promo codes, an admin and a few customers.
 *
 *   SEED_PASSWORD='something-local' npm run db:seed
 *
 * Passwords: taken from SEED_PASSWORD, or random and printed once to this console. Never commit them.
 * The seed empties the demo tables first, so it refuses to run in production unless SEED_CONFIRM=yes.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes } from "crypto";
import { existsSync } from "fs";
import path from "path";
import { BD_REVIEWERS, CATEGORIES, PRODUCTS, REVIEW_TEXTS, SELLERS } from "./data/catalog";
import { slugify } from "../src/lib/slug";
import { getProductImage } from "../src/lib/productImage";

const db = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === "production" && process.env.SEED_CONFIRM !== "yes") {
    throw new Error("Refusing to seed in production without SEED_CONFIRM=yes");
  }
  const password = process.env.SEED_PASSWORD || randomBytes(9).toString("base64url");
  const hash = await bcrypt.hash(password, 10);
  const now = Date.now();

  // Wipe in dependency order so the seed can be re-run.
  await db.orderItem.deleteMany();
  await db.payout.deleteMany();
  await db.order.deleteMany();
  await db.cartItem.deleteMany();
  await db.review.deleteMany();
  await db.flashDeal.deleteMany();
  await db.productSpec.deleteMany();
  await db.productVariant.deleteMany();
  await db.productImage.deleteMany();
  await db.product.deleteMany();
  await db.seller.deleteMany();
  await db.promoCode.deleteMany();
  await db.category.deleteMany();
  await db.user.deleteMany({ where: { email: { endsWith: ".srizoni.test" } } });

  // Categories (top level, then children)
  const catId = new Map<string, number>();
  for (const [i, c] of CATEGORIES.entries()) {
    const parent = await db.category.create({ data: { name: c.name, slug: c.slug, icon: c.icon, sortOrder: i } });
    catId.set(c.slug, parent.id);
    for (const [j, sub] of c.subs.entries()) {
      const child = await db.category.create({ data: { name: sub, slug: `${c.slug}-${slugify(sub)}`, parentId: parent.id, sortOrder: j } });
      catId.set(`${c.slug}#${j}`, child.id);
    }
  }

  // Admin, sellers, customers
  await db.user.create({ data: { name: "Srizoni Admin", email: "admin@srizoni.test", passwordHash: hash, role: "admin" } });
  const sellerIds: number[] = [];
  for (const [i, s] of SELLERS.entries()) {
    const user = await db.user.create({ data: { name: s.name, email: s.email, phone: `0171${1000000 + i * 1111}`, passwordHash: hash, role: "seller" } });
    const seller = await db.seller.create({
      data: {
        userId: user.id, shopName: s.shop, shopSlug: s.slug, businessCategory: s.category, status: "approved",
        description: `${s.shop} — verified Srizoni seller.`, businessAddress: "Dhaka, Bangladesh",
        rating: [4.9, 4.7, 4.8, 4.6, 4.9][i], commissionRate: 3,
      },
    });
    sellerIds.push(seller.id);
  }
  const customers = [];
  for (const [i, name] of BD_REVIEWERS.entries()) {
    customers.push(await db.user.create({ data: { name, email: `${name.toLowerCase()}${i}@customer.srizoni.test`, passwordHash: hash, role: "customer" } }));
  }

  // Products
  const created: { id: number; title: string; price: number; was: number }[] = [];
  for (const [i, def] of PRODUCTS.entries()) {
    const slug = slugify(def.title);
    const discount = Math.round(((def.was - def.price) / def.was) * 100);
    const subId = def.sub !== undefined ? catId.get(`${def.cat}#${def.sub}`) : undefined;
    const product = await db.product.create({
      data: {
        sellerId: sellerIds[def.seller], categoryId: subId ?? catId.get(def.cat)!, title: def.title, slug,
        description: `${def.title}. Genuine product sold by a verified Srizoni seller with cash on delivery, bKash and Nagad payment, and 7-day returns.`,
        price: def.price, originalPrice: def.was, discountPercent: discount, sku: `SRZ-${String(1000 + i)}`,
        stockQuantity: 20 + (i * 7) % 180, soldCount: def.sold, badge: def.badge ?? null, isFeatured: i % 4 === 0,
        createdAt: new Date(now - (PRODUCTS.length - i) * 3600_000 * 5),
      },
    });
    created.push({ id: product.id, title: def.title, price: def.price, was: def.was });
    for (let n = 1; n <= 4; n++) {
      const url = getProductImage(slug, n); // AI photo when the product has one, otherwise the drawn illustration
      const file = url.split("/").pop()!;
      if (!existsSync(path.join(__dirname, "..", "public", "images", "products", file))) throw new Error(`missing image ${file}: run scripts/generate-product-images.ts`);
      await db.productImage.create({ data: { productId: product.id, imageUrl: url, sortOrder: n - 1, altText: `${def.title} — view ${n}` } });
    }
    for (const c of def.colors ?? []) await db.productVariant.create({ data: { productId: product.id, variantType: "Color", variantValue: c, stockQuantity: 15, sku: `SRZ-${1000 + i}-${slugify(c)}` } });
    for (const s of def.sizes ?? []) await db.productVariant.create({ data: { productId: product.id, variantType: "Size", variantValue: s, stockQuantity: 15, sku: `SRZ-${1000 + i}-${slugify(s)}` } });
    const specs = def.specs ?? [["Brand", SELLERS[def.seller].shop], ["Origin", "Imported"], ["Warranty", "7-day return"]];
    for (const [k, [key, value]] of specs.entries()) await db.productSpec.create({ data: { productId: product.id, specKey: key, specValue: value, sortOrder: k } });
  }

  // Reviews: 3 on most products, then product rating / count are derived from them.
  let reviewCount = 0;
  for (const [i, p] of created.entries()) {
    const n = i % 5 === 4 ? 0 : 2 + (i % 3);
    for (let k = 0; k < n; k++) {
      const user = customers[(i * 3 + k) % customers.length];
      const rating = [5, 5, 4, 5, 4, 3][(i + k) % 6];
      await db.review.create({
        data: { productId: p.id, userId: user.id, rating, comment: REVIEW_TEXTS[(i + k) % REVIEW_TEXTS.length], helpfulCount: (i * 7 + k * 3) % 25, createdAt: new Date(now - (k + 1) * 86400_000 * (1 + (i % 9))) },
      });
      reviewCount++;
    }
    const agg = await db.review.aggregate({ where: { productId: p.id }, _avg: { rating: true }, _count: true });
    await db.product.update({ where: { id: p.id }, data: { rating: agg._avg.rating ?? 0, reviewCount: agg._count } });
  }

  // Lightning deals (6, ends in the future). Deal price = the product's sale price, original = its list price.
  const ends = [10 * 3600, 26 * 3600, 5 * 3600, 52 * 3600, 30 * 3600, 70 * 3600];
  for (const [i, idx] of [0, 3, 9, 22, 38, 17].entries()) {
    const p = created[idx];
    await db.flashDeal.create({
      data: { productId: p.id, dealPrice: Math.round(p.price * 0.9), originalPrice: p.was, startTime: new Date(now - 3600_000), endTime: new Date(now + ends[i] * 1000), totalStock: 100, soldStock: [62, 41, 88, 23, 70, 95][i] },
    });
  }

  await db.promoCode.createMany({
    data: [
      { code: "WELCOME10", discountType: "percentage", discountValue: 10, minOrderAmount: 0, maxUses: 1000 },
      { code: "SRIZONI20", discountType: "percentage", discountValue: 20, minOrderAmount: 2000, maxUses: 500 },
      { code: "FREESHIP", discountType: "fixed", discountValue: 60, minOrderAmount: 0, maxUses: 1000 },
    ],
  });

  console.log(`Seeded: ${CATEGORIES.length} categories, ${created.length} products, ${SELLERS.length} sellers, ${reviewCount} reviews, 6 deals, 3 promo codes.`);
  if (!process.env.SEED_PASSWORD) console.log(`Demo accounts use the password: ${password}  (printed once; admin@srizoni.test is the admin)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
