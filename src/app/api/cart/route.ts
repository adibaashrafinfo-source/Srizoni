import { limit } from "@/lib/rate-limit";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { approvedProductWhere } from "@/lib/products";
import { loadFreeDeliveryOverMinor } from "@/lib/delivery";
import {
  CART_COOKIE,
  cartCookieOptions,
  demoCartFromLines,
  findCartById,
  summariseCart,
} from "@/lib/cart";
import {
  isDemoMode,
  DEMO_CART_COOKIE,
  demoProductById,
  parseDemoCart,
  serialiseDemoCart,
  type DemoCartLine,
} from "@/lib/demo";

/**
 * Cart API — cookie-stored cart id, rows in MySQL.
 *
 *   GET    current cart
 *   POST   add item        { productId, quantity, variantId? }
 *   PATCH  update quantity { productId, quantity, variantId? }  (0 removes the line)
 *   DELETE remove item     { productId, variantId? }
 *
 * A product with options (Product.variantOptionName) needs a variantId; the
 * line and its stock are then that option's. Every body is validated with zod
 * before Prisma is touched (CLAUDE.md). Stock here is a convenience guard; the
 * authoritative check is in /api/checkout inside the transaction.
 */

const variantId = z.string().min(1).max(191).optional();

const addSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().positive().max(999).default(1),
  variantId,
});

const patchSchema = z.object({
  productId: z.string().min(1),
  quantity: z.number().int().min(0).max(999),
  variantId,
});

const deleteSchema = z.object({ productId: z.string().min(1), variantId });

function cartIdFrom(req: NextRequest): string | undefined {
  return req.cookies.get(CART_COOKIE)?.value;
}

/** Serialises to a shape the client can render without knowing about Decimal. */
async function cartPayload(cartId: string | undefined) {
  const cart = cartId ? await findCartById(cartId) : null;
  const totals = summariseCart(cart, { freeOverMinor: await loadFreeDeliveryOverMinor() });
  return { cartId: cart?.id ?? null, ...totals };
}

/**
 * Works out which option a request means. A product with options needs one
 * (and it must belong to that product); a product without options must not
 * get one. Returns the variant, or an error message for the shopper.
 */
async function resolveOption(
  productId: string,
  optionName: string | null,
  requested: string | undefined,
): Promise<{ variant: { id: string; stock: number } | null } | { error: string }> {
  if (!optionName) {
    return requested ? { error: "This product has no options." } : { variant: null };
  }
  if (!requested) return { error: "Choose an option first." };
  const variant = await prisma.productVariant.findFirst({
    where: { id: requested, productId },
    select: { id: true, stock: true },
  });
  return variant ? { variant } : { error: "That option is not available." };
}

// ---------------------------------------------------------------------------
// Preview mode (no DATABASE_URL): the whole cart lives in a cookie. Demo
// products have no options, so the option id is ignored here.
// ---------------------------------------------------------------------------

function demoLines(req: NextRequest): DemoCartLine[] {
  return parseDemoCart(req.cookies.get(DEMO_CART_COOKIE)?.value);
}

async function demoResponse(lines: DemoCartLine[], status = 200) {
  const res = NextResponse.json(
    { cartId: lines.length ? "demo" : null, ...summariseCart(demoCartFromLines(lines), { freeOverMinor: await loadFreeDeliveryOverMinor() }) },
    { status }
  );
  res.cookies.set(DEMO_CART_COOKIE, serialiseDemoCart(lines), cartCookieOptions);
  return res;
}

async function demoSetQuantity(req: NextRequest, productId: string, quantity: number, add: boolean) {
  const product = demoProductById(productId);
  if (!product) {
    return NextResponse.json({ error: "Product is not available" }, { status: 404 });
  }
  const lines = demoLines(req);
  const line = lines.find((l) => l.productId === productId);
  const nextQty = add ? (line?.quantity ?? 0) + quantity : quantity;
  if (nextQty > product.stock) {
    return NextResponse.json(
      { error: `Only ${product.stock} left in stock`, stock: product.stock },
      { status: 409 }
    );
  }
  const rest = lines.filter((l) => l.productId !== productId);
  return await demoResponse(nextQty > 0 ? [...rest, { productId, quantity: nextQty }] : rest);
}

export async function GET(req: NextRequest) {
  if (isDemoMode) return await demoResponse(demoLines(req));
  return NextResponse.json(await cartPayload(cartIdFrom(req)));
}

export async function POST(req: NextRequest) {
  const limited = limit(req, "cartAdd");
  if (limited) return limited;
  const parsed = addSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { productId, quantity, variantId: requestedVariant } = parsed.data;
  if (isDemoMode) return demoSetQuantity(req, productId, quantity, true);

  // Only approved vendors sell (CLAUDE.md): same filter as the storefront.
  const product = await prisma.product.findFirst({
    where: { id: productId, ...approvedProductWhere },
    select: { id: true, stock: true, variantOptionName: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product is not available" }, { status: 404 });
  }

  const option = await resolveOption(product.id, product.variantOptionName, requestedVariant);
  if ("error" in option) {
    return NextResponse.json({ error: option.error }, { status: 400 });
  }
  const variant = option.variant;
  const variantKey = variant?.id ?? "";
  const available = variant ? variant.stock : product.stock;

  // Reuse the cookie's cart only if it still exists; a stale id must not 500.
  const existingId = cartIdFrom(req);
  const existing = existingId ? await prisma.cart.findUnique({ where: { id: existingId } }) : null;
  const cart = existing ?? (await prisma.cart.create({ data: {} }));

  const key = { cartId_productId_variantKey: { cartId: cart.id, productId, variantKey } };
  const line = await prisma.cartItem.findUnique({ where: key });
  const nextQty = (line?.quantity ?? 0) + quantity;

  if (nextQty > available) {
    return NextResponse.json({ error: `Only ${available} left in stock`, stock: available }, { status: 409 });
  }

  await prisma.cartItem.upsert({
    where: key,
    update: { quantity: nextQty },
    create: { cartId: cart.id, productId, quantity, variantId: variant?.id ?? null, variantKey },
  });
  await prisma.cart.update({ where: { id: cart.id }, data: { updatedAt: new Date() } });

  const res = NextResponse.json(await cartPayload(cart.id));
  res.cookies.set(CART_COOKIE, cart.id, cartCookieOptions);
  return res;
}

export async function PATCH(req: NextRequest) {
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const { productId, quantity, variantId: requestedVariant } = parsed.data;
  if (isDemoMode) return demoSetQuantity(req, productId, quantity, false);

  const cartId = cartIdFrom(req);
  if (!cartId) return NextResponse.json({ error: "No cart" }, { status: 404 });

  const line = await prisma.cartItem.findUnique({
    where: {
      cartId_productId_variantKey: { cartId, productId, variantKey: requestedVariant ?? "" },
    },
    include: {
      product: { select: { stock: true, title: true } },
      variant: { select: { stock: true } },
    },
  });
  if (!line) return NextResponse.json({ error: "Item not in cart" }, { status: 404 });

  if (quantity === 0) {
    await prisma.cartItem.delete({ where: { id: line.id } });
  } else {
    const available = line.variant ? line.variant.stock : line.product.stock;
    if (quantity > available) {
      return NextResponse.json({ error: `Only ${available} left in stock`, stock: available }, { status: 409 });
    }
    await prisma.cartItem.update({ where: { id: line.id }, data: { quantity } });
  }

  return NextResponse.json(await cartPayload(cartId));
}

export async function DELETE(req: NextRequest) {
  const parsed = deleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  if (isDemoMode) return demoSetQuantity(req, parsed.data.productId, 0, false);

  const cartId = cartIdFrom(req);
  if (!cartId) return NextResponse.json({ error: "No cart" }, { status: 404 });

  await prisma.cartItem.deleteMany({
    where: { cartId, productId: parsed.data.productId, variantKey: parsed.data.variantId ?? "" },
  });
  return NextResponse.json(await cartPayload(cartId));
}
