import Footer from "@/components/home/Footer";
import ListingPager from "@/components/listing/ListingPager";
import ProductResults from "@/components/listing/ProductResults";
import { loadListing } from "@/lib/listing";

// Search results — reads ?q= and ?page= per request.
export const dynamic = "force-dynamic";

const MAX_QUERY_LENGTH = 100;

export default async function SearchPage({
  searchParams,
}: {
  searchParams: { q?: string; page?: string };
}) {
  const q = (searchParams.q ?? "").trim().slice(0, MAX_QUERY_LENGTH);
  const result = q ? await loadListing({ q, page: Number(searchParams.page ?? "1") }) : null;

  return (
    <>
      <main className="container listing">
        <h1 className="listing__title">{q ? <>Results for &ldquo;{q}&rdquo;</> : "Search"}</h1>

        {result ? (
          <>
            <ProductResults
              products={result.products}
              emptyText={`No products match “${q}”. Try a shorter or different word.`}
            />
            <ListingPager
              basePath="/search"
              params={{ q }}
              page={result.page}
              hasPrev={result.hasPrev}
              hasNext={result.hasNext}
            />
          </>
        ) : (
          <p className="empty-note">Type a product name, brand or category in the search bar above.</p>
        )}
      </main>
      <Footer />
    </>
  );
}
