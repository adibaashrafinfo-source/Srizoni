import LightningDeals from "@/components/deals/LightningDeals";
import RecentlyViewed from "@/components/product/RecentlyViewed";
import PayLaterBand from "@/components/home/PayLaterBand";
import ExploreSection from "@/components/home/ExploreSection";
import { getSiteContent } from "@/lib/site-content";
import { listDeals, listProducts, listTopCategories } from "@/lib/products";

export default async function HomePage() {
  const [deals, categories, first, site] = await Promise.all([listDeals(6), listTopCategories(), listProducts({ take: 20 }), getSiteContent()]);
  return (
    <div className="space-y-6">
      <LightningDeals deals={deals} />
      <PayLaterBand content={site.payLater} />
      <RecentlyViewed />
      <ExploreSection categories={categories} initial={first.items} initialTotal={first.total} />
    </div>
  );
}
