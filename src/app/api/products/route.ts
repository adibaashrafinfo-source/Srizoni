import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { productCardInclude, approvedProductWhere, PRODUCTS_PAGE_SIZE } from "@/lib/products";
import { getSessionVendor } from "@/lib/vendor";
import { isDemoMode, demoProductPage } from "@/lib/demo";
import { productInputSchema, missingCategory, createProduct } from "@/lib/product-input";

// GET /api/products?category=&q=&page=  -> storefront product grid
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get("category")?.slice(0, 100) || undefined;
  const q = searchParams.get("q")?.slice(0, 100) || undefined;
  // "abc", "-5" or "1e9" would otherwise reach the database as a bad skip and answer 500.
  const rawPage = Number(searchParams.get("page") || "1");
  const page = Number.isInteger(rawPage) && rawPage >= 1 && rawPage <= 10_000 ? rawPage : 1;
  const pageSize = PRODUCTS_PAGE_SIZE;

  if (isDemoMode) {
    const products = demoProductPage({ category, q, page, pageSize });
    return NextResponse.json({ products, page, pageSize });
  }

  const products = await prisma.product.findMany({
    where: {
      ...approvedProductWhere,
      ...(category ? { category: { slug: category } } : {}),
      ...(q ? { title: { contains: q } } : {}),
    },
    include: productCardInclude,
    skip: (page - 1) * pageSize,
    take: pageSize,
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ products, page, pageSize });
}

// POST /api/products -> vendor creates a product (vendorId comes from the
// session, never from the body). Validation and creation are shared with the
// admin route in src/lib/product-input.ts.
export async function POST(req: NextRequest) {
  const { vendor, reason } = await getSessionVendor();
  if (!vendor) {
    // 401 when we do not know who this is, 403 when we do but they may not list.
    const status = reason === "UNAUTHENTICATED" ? 401 : 403;
    const error =
      reason === "UNAUTHENTICATED"
        ? "Sign in to your vendor account to add products."
        : reason === "NOT_A_VENDOR"
          ? "This account has no vendor store."
          : "Your store is not approved yet, so it cannot list products.";
    return NextResponse.json({ error }, { status });
  }

  const body = await req.json().catch(() => null);
  if (body === null) {
    return NextResponse.json({ error: "Expected a JSON body." }, { status: 400 });
  }

  const parsed = productInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;

  // A categoryId from the client is just an id — confirm it exists before use.
  const categoryError = await missingCategory(data.categoryId);
  if (categoryError) {
    return NextResponse.json({ error: { fieldErrors: { categoryId: [categoryError] } } }, { status: 400 });
  }

  const product = await createProduct(vendor.id, data);
  return NextResponse.json({ product }, { status: 201 });
}
