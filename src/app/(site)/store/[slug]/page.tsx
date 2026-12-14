import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Footer from "@/components/home/Footer";
import ListingPager from "@/components/listing/ListingPager";
import ProductResults from "@/components/listing/ProductResults";
import { loadListing } from "@/lib/listing";
import { isDemoMode, demoVendors } from "@/lib/demo";

// Vendor store page. Only APPROVED vendors have a public page; anything else is a 404.
export const dynamic = "force-dynamic";

async function findStore(slug: string): Promise<{ storeName: string; storeSlug: string } | null> {
  if (isDemoMode) {
    return demoVendors.find((v) => v.storeSlug === slug) ?? null;
  }
  return prisma.vendor.findFirst({
    where: { storeSlug: slug, status: "APPROVED" },
    select: { storeName: true, storeSlug: true },
  });
}

export default async function StorePage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { page?: string };
}) {
  const store = await findStore(params.slug);
  if (!store) notFound();

  const result = await loadListing({
    vendorSlug: store.storeSlug,
    page: Number(searchParams.page ?? "1"),
  });

  return (
    <>
      <main className="container listing">
        <h1 className="listing__title">{store.storeName}</h1>
        <p className="listing__lede">Products from this seller.</p>
        <ProductResults
          products={result.products}
          emptyText="This store has no products listed yet."
        />
        <ListingPager
          basePath={`/store/${store.storeSlug}`}
          params={{}}
          page={result.page}
          hasPrev={result.hasPrev}
          hasNext={result.hasNext}
        />
      </main>
      <Footer />
    </>
  );
}
