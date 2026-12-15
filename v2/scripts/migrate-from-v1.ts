/**
 * One-way data migration: the live v1 database (cuid ids, Vendor/Coupon/…) -> the v2 database (integer ids, PRD schema).
 *
 *   V1_DATABASE_URL=mysql://…  DATABASE_URL=mysql://…  npx tsx scripts/migrate-from-v1.ts            # dry run (default)
 *   … npx tsx scripts/migrate-from-v1.ts --apply [--export-dir ./v1-export] [--reset]
 *
 * Safety rules:
 *  - v1 is opened READ ONLY (SET SESSION TRANSACTION READ ONLY + only SELECTs). It is never changed.
 *  - The two URLs must point at different databases; the script refuses to run otherwise.
 *  - The target must be empty. --reset empties the v2 data tables first (refused when NODE_ENV=production
 *    unless CONFIRM_RESET=yes). Everything is written in one transaction: either all of it lands or none.
 *  - Data v2 has no table for (courier bookings, saved addresses, site content, …)
 *    is written to --export-dir as JSON so nothing is lost silently, and listed in the report.
 *  - Passwords are bcrypt hashes in both systems and are copied as-is: customers keep their passwords.
 */
import { PrismaClient, Prisma } from "@prisma/client";
import mysql from "mysql2/promise";
import { mkdirSync, writeFileSync } from "fs";
import path from "path";

type Row = Record<string, any>;
const args = process.argv.slice(2);
const APPLY = args.includes("--apply");
const RESET = args.includes("--reset");
// --admin-only: keep ONLY the admin account(s) (same login + password) and the categories. No customers, sellers, products, orders.
const ADMIN_ONLY = args.includes("--admin-only");
const exportDir = args.includes("--export-dir") ? args[args.indexOf("--export-dir") + 1] : null;
const DEFAULT_COMMISSION = Number(process.env.DEFAULT_COMMISSION_PERCENT ?? 3);

const warnings: string[] = [];
const warn = (m: string) => warnings.push(m);
const num = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const clip = (s: string | null | undefined, n: number) => (s ?? "").slice(0, n);

function dbName(url: string) {
  const u = new URL(url);
  return `${u.hostname}:${u.port || 3306}${u.pathname}`;
}

const ORDER_STATUS: Record<string, string> = { PENDING_PAYMENT: "pending", PAID: "confirmed", PROCESSING: "processing", SHIPPED: "shipped", DELIVERED: "delivered", CANCELLED: "cancelled" };
const PAY_METHOD: Record<string, string> = { BKASH: "bkash", NAGAD: "nagad", COD: "cod" };
const PAY_STATUS: Record<string, string> = { PENDING_VERIFICATION: "pending", VERIFIED: "paid", FAILED: "failed", REFUNDED: "refunded" };
const ROLE: Record<string, string> = { CUSTOMER: "customer", VENDOR: "seller", ADMIN: "admin" };

async function main() {
  const v1Url = process.env.V1_DATABASE_URL;
  const v2Url = process.env.DATABASE_URL;
  if (!v1Url || !v2Url) throw new Error("Set both V1_DATABASE_URL (old site, read only) and DATABASE_URL (new v2 database).");
  if (dbName(v1Url) === dbName(v2Url)) throw new Error("V1_DATABASE_URL and DATABASE_URL point at the same database. Refusing.");

  const v1 = await mysql.createConnection(v1Url);
  await v1.query("SET SESSION TRANSACTION READ ONLY");
  const q = async (sql: string): Promise<Row[]> => (await v1.query(sql))[0] as Row[];
  const prisma = new PrismaClient();

  console.log(`Mode: ${APPLY ? "APPLY (writes to v2)" : "DRY RUN (nothing is written)"}`);
  console.log(`v1: ${dbName(v1Url)} (read only)   v2: ${dbName(v2Url)}`);

  // ---------- read v1 ----------
  let [users, vendors, cats, products, images, specs, variants, orders, items, reviews, coupons] = await Promise.all([
    q("SELECT * FROM User ORDER BY createdAt, id"), q("SELECT * FROM Vendor ORDER BY createdAt, id"), q("SELECT * FROM Category ORDER BY id"),
    q("SELECT * FROM Product ORDER BY createdAt, id"), q("SELECT * FROM ProductImage ORDER BY productId, sortOrder"), q("SELECT * FROM ProductSpec ORDER BY productId, sortOrder"),
    q("SELECT * FROM ProductVariant ORDER BY productId, sortOrder"), q("SELECT * FROM `Order` ORDER BY createdAt, id"), q("SELECT * FROM OrderItem ORDER BY id"),
    q("SELECT * FROM Review ORDER BY createdAt, id"), q("SELECT * FROM Coupon ORDER BY createdAt, id"),
  ]);
  let payouts = await q("SELECT * FROM Payout ORDER BY createdAt, id");
  let contactMessages = await q("SELECT * FROM ContactMessage ORDER BY createdAt, id");
  const unported = {
    courierBookings: await q("SELECT * FROM CourierBooking"),
    addresses: await q("SELECT * FROM Address"),
    siteSettings: await q("SELECT * FROM SiteSetting"),
    siteLinks: await q("SELECT * FROM SiteLink"),
    heroSlides: await q("SELECT * FROM HeroSlide"),
  };

  if (ADMIN_ONLY) {
    users = users.filter((u) => u.role === "ADMIN");
    if (users.length === 0) throw new Error("--admin-only: no ADMIN user found in v1.");
    vendors = []; products = []; images = []; specs = []; variants = []; orders = []; items = []; reviews = []; coupons = []; payouts = []; contactMessages = [];
    console.log(`ADMIN-ONLY mode: importing ${users.length} admin account(s) + categories. Customers, sellers, products, orders are NOT imported.`);
  }

  // ---------- id maps (cuid -> int), assigned in a stable order ----------
  const idMap = (rows: Row[]) => new Map(rows.map((r, i) => [r.id as string, i + 1]));
  const userId = idMap(users), vendorId = idMap(vendors), productId = idMap(products), variantId = idMap(variants), orderId = idMap(orders);

  // Categories: parents before children; products with no category go to an "Uncategorized" bucket.
  const catRows: Row[] = [...cats].sort((a, b) => (a.parentId ? 1 : 0) - (b.parentId ? 1 : 0));
  const catId = new Map(catRows.map((c, i) => [c.id as string, i + 1]));
  let uncategorizedId: number | null = null;
  if (products.some((p) => !p.categoryId)) {
    uncategorizedId = catRows.length + 1;
    warn(`${products.filter((p) => !p.categoryId).length} product(s) had no category → placed in "Uncategorized".`);
  }

  // ---------- derived numbers ----------
  const liveReviews = reviews.filter((r) => !r.isHidden);
  if (reviews.length !== liveReviews.length) warn(`${reviews.length - liveReviews.length} hidden review(s) NOT migrated (v2 has no moderation flag).`);
  const reviewAgg = new Map<string, { sum: number; n: number }>();
  for (const r of liveReviews) {
    const a = reviewAgg.get(r.productId) ?? { sum: 0, n: 0 };
    a.sum += r.rating; a.n += 1; reviewAgg.set(r.productId, a);
  }
  const cancelled = new Set(orders.filter((o) => o.status === "CANCELLED").map((o) => o.id));
  const sold = new Map<string, number>();
  for (const it of items) if (!cancelled.has(it.orderId)) sold.set(it.productId, (sold.get(it.productId) ?? 0) + it.quantity);

  // ---------- build v2 rows ----------
  const approvedVendorUsers = new Set(vendors.filter((v) => v.status === "APPROVED").map((v) => v.userId));
  const userRows = users.map((u) => {
    let role = ROLE[u.role] ?? "customer";
    // v2 rule: the seller role exists only for an approved shop.
    if (role === "seller" && !approvedVendorUsers.has(u.id)) role = "customer";
    return { id: userId.get(u.id)!, name: clip(u.name, 100) || u.email, email: String(u.email).toLowerCase(), phone: u.phone ? clip(u.phone, 20) : null, passwordHash: u.passwordHash, role: role as any, sessionVersion: Number(u.sessionVersion ?? 0), createdAt: u.createdAt };
  });
  const emails = new Set<string>();
  for (const u of userRows) { if (emails.has(u.email)) throw new Error(`Duplicate email after lower-casing: ${u.email}`); emails.add(u.email); }

  const sellerRows = vendors.map((v) => {
    const status = v.status === "APPROVED" ? "approved" : v.status === "SUSPENDED" || v.status === "REJECTED" ? "suspended" : "pending";
    if (v.status === "REJECTED") warn(`Vendor "${v.storeName}" was REJECTED → imported as suspended (v2 has no rejected state).`);
    return { id: vendorId.get(v.id)!, userId: userId.get(v.userId)!, shopName: clip(v.storeName, 200), shopSlug: clip(v.storeSlug, 200), businessAddress: null, status: status as any, commissionRate: v.commissionPct === null ? DEFAULT_COMMISSION : num(v.commissionPct), createdAt: v.createdAt };
  });
  const sellersWithNullRate = vendors.filter((v) => v.commissionPct === null).length;
  if (sellersWithNullRate) warn(`${sellersWithNullRate} vendor(s) used the default commission; their rate is now stored explicitly as ${DEFAULT_COMMISSION}% (set DEFAULT_COMMISSION_PERCENT to change).`);

  const categoryRows = catRows.map((c, i) => ({ id: i + 1, name: clip(c.name, 100), slug: clip(c.slug, 100), parentId: c.parentId ? catId.get(c.parentId) ?? null : null, sortOrder: i, isActive: true }));
  if (uncategorizedId) categoryRows.push({ id: uncategorizedId, name: "Uncategorized", slug: "uncategorized", parentId: null, sortOrder: 999, isActive: true });

  const productRows = products.map((p) => {
    const price = num(p.price), original = p.compareAtPrice ? Math.max(num(p.compareAtPrice), price) : price;
    const badges = Array.isArray(p.badges) ? p.badges : typeof p.badges === "string" ? JSON.parse(p.badges) : [];
    const agg = reviewAgg.get(p.id);
    if (num(p.shippingFee) > 0) warn(`Product "${p.title}" had its own shipping fee (৳${num(p.shippingFee)}); v2 uses one flat rule (free over ৳1,500, else ৳60).`);
    return {
      id: productId.get(p.id)!, sellerId: vendorId.get(p.vendorId)!, categoryId: p.categoryId ? catId.get(p.categoryId)! : uncategorizedId!, title: clip(p.title, 300), slug: clip(p.slug, 300), description: p.description || null,
      price, originalPrice: original, discountPercent: original > price ? Math.round(((original - price) / original) * 100) : 0, stockQuantity: p.stock, soldCount: sold.get(p.id) ?? 0,
      rating: agg ? Number((agg.sum / agg.n).toFixed(2)) : 0, reviewCount: agg?.n ?? 0, badge: badges[0] ? clip(String(badges[0]), 50) : null, isActive: !!p.isActive, createdAt: p.createdAt,
    };
  });
  const imageRows = images.filter((i) => productId.has(i.productId)).map((i, n) => ({ id: n + 1, productId: productId.get(i.productId)!, imageUrl: clip(i.url, 500), sortOrder: i.sortOrder }));
  const variantRows = variants.map((v) => {
    const parent = products.find((p) => p.id === v.productId)!;
    return { id: variantId.get(v.id)!, productId: productId.get(v.productId)!, variantType: clip(parent.variantOptionName || "Option", 50), variantValue: clip(v.value, 100), priceAdjustment: 0, stockQuantity: v.stock, sku: v.sku ? clip(v.sku, 50) : null };
  });
  // v1 product facts v2 has no column for are kept as visible spec rows so the information survives.
  let specId = 0;
  const specRows: Prisma.ProductSpecCreateManyInput[] = [];
  const addSpec = (p: Row, key: string, value: string, order: number) => specRows.push({ id: ++specId, productId: productId.get(p.id)!, specKey: clip(key, 100), specValue: clip(value, 300), sortOrder: order });
  for (const p of products) {
    let order = 0;
    for (const s of specs.filter((s) => s.productId === p.id)) addSpec(p, s.label, s.value, order++);
    if (p.condition && p.condition !== "NEW") addSpec(p, "Condition", String(p.condition).toLowerCase(), order++);
    if (p.warrantyText) addSpec(p, "Warranty", p.warrantyText, order++);
    if (p.returnDays !== undefined) addSpec(p, "Returns", p.returnDays > 0 ? `${p.returnDays}-day returns` : "No returns", order++);
    if (p.deliveryMinDays) addSpec(p, "Delivery", `${p.deliveryMinDays}–${p.deliveryMaxDays} days`, order++);
  }

  const orderNo = new Map<string, string>();
  orders.forEach((o, i) => orderNo.set(o.id, `SRZ-${new Date(o.createdAt).toISOString().slice(2, 10).replace(/-/g, "")}-${String(i + 1).padStart(4, "0")}`));
  const orderRows = orders.map((o) => ({
    id: orderId.get(o.id)!, orderNumber: orderNo.get(o.id)!, userId: userId.get(o.customerId)!, subtotal: num(o.subtotal), shippingFee: num(o.deliveryFee), taxAmount: 0, discountAmount: num(o.discount), totalAmount: num(o.total),
    paymentMethod: PAY_METHOD[o.paymentMethod] as any, paymentStatus: PAY_STATUS[o.paymentStatus] as any, status: ORDER_STATUS[o.status] as any, createdAt: o.createdAt,
    // The wallet transaction id / sender now have their own columns; the coupon code and v1 id ride along in the address JSON.
    paymentReference: o.paymentReference ? clip(String(o.paymentReference).toUpperCase(), 40) : null, paymentSender: o.paymentSender ? clip(o.paymentSender, 20) : null,
    shippingAddress: { fullName: o.shippingName, phone: o.shippingPhone, division: "—", district: "—", address: o.shippingAddress, legacy: { paymentReference: o.paymentReference ?? null, paymentSender: o.paymentSender ?? null, couponCode: o.couponCode ?? null, v1OrderId: o.id } },
  }));
  const payoutId = new Map<string, number>(payouts.map((p, n) => [p.id, n + 1]));
  const payoutRows = payouts.map((p) => ({ id: payoutId.get(p.id)!, sellerId: vendorId.get(p.vendorId)!, amount: num(p.amount), status: (p.status === "PAID" ? "paid" : p.status === "PROCESSING" ? "processing" : "unpaid") as any, method: p.method ? clip(p.method, 30) : null, reference: p.reference ? clip(p.reference, 191) : null, createdAt: p.createdAt, paidAt: p.paidAt }));
  const messageRows = contactMessages.map((m, n) => ({ id: n + 1, name: clip(m.name, 80), email: clip(m.email, 191), phone: m.phone ? clip(m.phone, 20) : null, message: m.message, createdAt: m.createdAt, handledAt: m.handledAt }));
  const itemRows = items.map((it, n) => ({
    id: n + 1, payoutId: it.payoutId ? payoutId.get(it.payoutId) ?? null : null, orderId: orderId.get(it.orderId)!, productId: productId.get(it.productId)!, sellerId: vendorId.get(it.vendorId)!, variantId: it.variantId ? variantId.get(it.variantId) ?? null : null,
    quantity: it.quantity, unitPrice: num(it.unitPrice), totalPrice: num(it.lineTotal), commissionRate: num(it.commissionPct),
  }));
  const reviewRows = liveReviews.map((r, n) => ({ id: n + 1, productId: productId.get(r.productId)!, userId: userId.get(r.customerId)!, rating: r.rating, comment: r.comment, helpfulCount: 0, createdAt: r.createdAt }));
  const promoRows = coupons.map((c, n) => {
    if (c.maxDiscount) warn(`Coupon ${c.code}: max-discount cap (৳${num(c.maxDiscount)}) is not supported in v2 and was dropped.`);
    if (c.startsAt) warn(`Coupon ${c.code}: start date is not supported in v2 and was dropped.`);
    return { id: n + 1, code: String(c.code).toUpperCase().slice(0, 50), discountType: (c.discountType === "PERCENT" ? "percentage" : "fixed") as any, discountValue: num(c.value), minOrderAmount: num(c.minSubtotal), maxUses: c.usageLimit, usedCount: c.usedCount, expiresAt: c.endsAt, isActive: !!c.isActive };
  });

  // ---------- report ----------
  const sum = (rows: Row[], k: string) => Math.round(rows.reduce((n, r) => n + num(r[k]), 0) * 100) / 100;
  const report = [
    ["users", users.length, userRows.length], ["vendors → sellers", vendors.length, sellerRows.length], ["categories", cats.length, categoryRows.length], ["products", products.length, productRows.length],
    ["product images", images.length, imageRows.length], ["variants", variants.length, variantRows.length], ["orders", orders.length, orderRows.length], ["order items", items.length, itemRows.length],
    ["reviews", reviews.length, reviewRows.length], ["coupons → promo codes", coupons.length, promoRows.length], ["payouts", payouts.length, payoutRows.length], ["contact messages", contactMessages.length, messageRows.length],
  ];
  console.table(report.map(([name, from, to]) => ({ table: name, v1: from, v2: to })));
  console.log(`Money check — order totals v1 ${sum(orders, "total")} / v2 ${sum(orderRows, "totalAmount")};  item totals v1 ${sum(items, "lineTotal")} / v2 ${sum(itemRows, "totalPrice")}`);
  console.log("Not migrated (exported as JSON if --export-dir is given): " + Object.entries(unported).map(([k, v]) => `${k}=${v.length}`).join(", ") + ", carts (anonymous cookie carts), password-reset tokens");
  const unpaid = payouts.filter((p) => p.status !== "PAID").length;
  if (unpaid) warn(`${unpaid} payout(s) are not PAID yet; they were imported as unpaid/processing. Settle or finish them in v1 before cut-over so nothing is paid twice.`);
  const badRef = orders.filter((o) => o.paymentReference && !/^[A-Za-z0-9]{6,40}$/.test(String(o.paymentReference))).length;
  if (badRef) warn(`${badRef} order(s) have a v1 payment reference that does not look like a bKash/Nagad TrxID (imported as typed, upper-cased).`);
  const dupRef = new Set<string>(); let dups = 0;
  for (const o of orders) { if (!o.paymentReference || o.status === "CANCELLED") continue; const k = String(o.paymentReference).toUpperCase(); if (dupRef.has(k)) dups++; dupRef.add(k); }
  if (dups) warn(`${dups} non-cancelled order(s) share a payment reference with another order (v1 allowed it); check them by hand.`);
  const openBookings = unported.courierBookings.filter((c) => ["pending", "booked"].includes(c.status)).length;
  if (openBookings) warn(`${openBookings} courier booking(s) are still open; v2 has no courier feature.`);
  if (warnings.length) console.log("\nWarnings:\n" + warnings.map((w) => " - " + w).join("\n"));

  if (sum(orders, "total") !== sum(orderRows, "totalAmount") || sum(items, "lineTotal") !== sum(itemRows, "totalPrice")) throw new Error("Money totals differ between v1 and v2 rows. Aborting.");

  if (exportDir) {
    mkdirSync(exportDir, { recursive: true });
    for (const [k, v] of Object.entries(unported)) writeFileSync(path.join(exportDir, `${k}.json`), JSON.stringify(v, null, 2));
    writeFileSync(path.join(exportDir, "id-map-orders.json"), JSON.stringify(orders.map((o) => ({ v1: o.id, v2: orderId.get(o.id), orderNumber: orderNo.get(o.id) })), null, 2));
    console.log(`Exported unported tables + order id map to ${exportDir}`);
  }

  if (!APPLY) { console.log("\nDry run finished. Re-run with --apply to write."); await prisma.$disconnect(); await v1.end(); return; }

  // ---------- write v2 ----------
  if (RESET) {
    if (process.env.NODE_ENV === "production" && process.env.CONFIRM_RESET !== "yes") throw new Error("--reset in production needs CONFIRM_RESET=yes");
    await prisma.$transaction([prisma.contactMessage.deleteMany(), prisma.passwordResetToken.deleteMany(), prisma.review.deleteMany(), prisma.orderItem.deleteMany(), prisma.payout.deleteMany(), prisma.order.deleteMany(), prisma.cartItem.deleteMany(), prisma.flashDeal.deleteMany(), prisma.promoCode.deleteMany(), prisma.productSpec.deleteMany(), prisma.productVariant.deleteMany(), prisma.productImage.deleteMany(), prisma.product.deleteMany(), prisma.category.deleteMany(), prisma.seller.deleteMany(), prisma.user.deleteMany()]);
  }
  const existing = (await prisma.user.count()) + (await prisma.product.count()) + (await prisma.order.count()) + (await prisma.payout.count());
  if (existing > 0) throw new Error("The v2 database is not empty. Use a fresh database, or --reset on a rehearsal copy.");

  await prisma.$transaction(
    async (tx) => {
      await tx.user.createMany({ data: userRows });
      await tx.seller.createMany({ data: sellerRows });
      await tx.category.createMany({ data: categoryRows.filter((c) => !c.parentId) });
      await tx.category.createMany({ data: categoryRows.filter((c) => c.parentId) });
      await tx.product.createMany({ data: productRows });
      await tx.productImage.createMany({ data: imageRows });
      await tx.productVariant.createMany({ data: variantRows });
      await tx.productSpec.createMany({ data: specRows });
      await tx.order.createMany({ data: orderRows });
      await tx.payout.createMany({ data: payoutRows });
      await tx.orderItem.createMany({ data: itemRows });
      await tx.review.createMany({ data: reviewRows });
      await tx.promoCode.createMany({ data: promoRows });
      await tx.contactMessage.createMany({ data: messageRows });
    },
    { timeout: 10 * 60 * 1000, maxWait: 30 * 1000 },
  );

  // ---------- verify what actually landed ----------
  const got = { users: await prisma.user.count(), sellers: await prisma.seller.count(), products: await prisma.product.count(), orders: await prisma.order.count(), items: await prisma.orderItem.count(), reviews: await prisma.review.count(), promos: await prisma.promoCode.count(), payouts: await prisma.payout.count(), messages: await prisma.contactMessage.count() };
  const agg = await prisma.order.aggregate({ _sum: { totalAmount: true } });
  const ok = got.users === userRows.length && got.sellers === sellerRows.length && got.products === productRows.length && got.orders === orderRows.length && got.items === itemRows.length && got.reviews === reviewRows.length && got.promos === promoRows.length && got.payouts === payoutRows.length && got.messages === messageRows.length && Math.round(Number(agg._sum.totalAmount ?? 0) * 100) / 100 === sum(orders, "total");
  console.log("\nWritten to v2:", got, "order total sum:", Number(agg._sum.totalAmount ?? 0));
  console.log(ok ? "VERIFIED: counts and money totals match v1." : "MISMATCH after write — do NOT cut over.");
  await prisma.$disconnect();
  await v1.end();
  if (!ok) process.exit(2);
}

main().catch((e) => { console.error("FAILED:", e.message); process.exit(1); });
