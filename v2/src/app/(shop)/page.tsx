import LightningDeals from "@/components/deals/LightningDeals";
import RecentlyViewed from "@/components/product/RecentlyViewed";
import HeroBanner from "@/components/home/HeroBanner";
import CategoryStrip from "@/components/home/CategoryStrip";
import PayLaterBand from "@/components/home/PayLaterBand";
import ExploreSection from "@/components/home/ExploreSection";
import { getSiteContent } from "@/lib/site-content";
import { listDeals, listProducts, listProductsBySlugs, listTopCategories } from "@/lib/products";

export default async function HomePage() {
  const [deals, categories, first, site] = await Promise.all([listDeals(6), listTopCategories(), listProducts({ take: 20 }), getSiteContent()]);
  const banner = await listProductsBySlugs([...new Set(site.hero.flatMap((s) => s.products))]);
  const bySlug = new Map(banner.map((p) => [p.slug, p]));
  const slides = site.hero.map((s) => ({ ...s, items: s.products.flatMap((slug) => bySlug.get(slug) ?? []) }));
  return (
    <div className="space-y-6">
      <HeroBanner slides={slides} />
      <CategoryStrip categories={categories} />
      <LightningDeals deals={deals} />
      <PayLaterBand content={site.payLater} />
      <RecentlyViewed />
      <ExploreSection categories={categories} initial={first.items} initialTotal={first.total} />
    </div>
  );
}
