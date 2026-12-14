import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import Footer from "@/components/home/Footer";
import ListingPager from "@/components/listing/ListingPager";
import ProductResults from "@/components/listing/ProductResults";
import { loadListing } from "@/lib/listing";
import { isDemoMode, demoCategories } from "@/lib/demo";

// Category listing — products directly in this category (not its children).
export const dynamic = "force-dynamic";

async function findCategory(slug: string): Promise<{ name: string; slug: string } | null> {
  if (isDemoMode) {
    return demoCategories.find((c) => c.slug === slug) ?? null;
  }
  return prisma.category.findUnique({
    where: { slug },
    select: { name: true, slug: true },
  });
}

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { page?: string };
}) {
  const category = await findCategory(params.slug);
  if (!category) notFound();

  const result = await loadListing({
    categorySlug: category.slug,
    page: Number(searchParams.page ?? "1"),
  });

  return (
    <>
      <main className="container listing">
        <h1 className="listing__title">{category.name}</h1>
        <ProductResults
          products={result.products}
          emptyText="No products in this category yet. Check back soon."
        />
        <ListingPager
          basePath={`/category/${category.slug}`}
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
