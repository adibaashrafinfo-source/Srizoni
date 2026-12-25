import LightningDeals from "@/components/deals/LightningDeals";
import RecentlyViewed from "@/components/product/RecentlyViewed";
import HeroBanner from "@/components/home/HeroBanner";
import CategoryStrip from "@/components/home/CategoryStrip";
import PayLaterBand from "@/components/home/PayLaterBand";
import ExploreSection from "@/components/home/ExploreSection";
import JsonLd from "@/components/seo/JsonLd";
import { organizationLd, pageMeta } from "@/lib/seo";
import { getSiteContent } from "@/lib/site-content";
import { listDeals, listProducts, listTopCategories } from "@/lib/products";

export const metadata = pageMeta({
  title: "Srizoni: Online Shopping in Bangladesh | bKash, Nagad, COD", fullTitle: true, path: "/",
  description: "Shop fashion, electronics and home essentials from sellers across Bangladesh. Pay by bKash, Nagad or cash on delivery, with easy returns.",
});

export default async function HomePage() {
  const [deals, categories, first, site] = await Promise.all([listDeals(6), listTopCategories(), listProducts({ take: 20 }), getSiteContent()]);
  return (
    <div className="space-y-6">
      <JsonLd data={organizationLd()} />
      <h1 className="sr-only">Srizoni: online shopping in Bangladesh</h1>
      <HeroBanner slides={site.hero} />
      <CategoryStrip categories={categories} />
      <LightningDeals deals={deals} />
      <PayLaterBand content={site.payLater} />
      <RecentlyViewed />
      <ExploreSection categories={categories} initial={first.items} initialTotal={first.total} />
    </div>
  );
}
