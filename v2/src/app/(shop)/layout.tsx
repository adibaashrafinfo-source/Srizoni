import AnnouncementBar from "@/components/layout/AnnouncementBar";
import Header from "@/components/layout/Header";
import TrustBar from "@/components/layout/TrustBar";
import MobileTabBar from "@/components/layout/MobileTabBar";
import Footer from "@/components/layout/Footer";
import SpinWheelPopup from "@/components/spin-wheel/SpinWheelPopup";
import { listTopCategories } from "@/lib/products";
import { getSiteContent } from "@/lib/site-content";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [categories, site] = await Promise.all([listTopCategories(), getSiteContent()]);
  return (
    <>
      <AnnouncementBar content={site.announcement} />
      <Header categories={categories} />
      <TrustBar content={site.trust} />
      <main id="main" tabIndex={-1} className="outline-none mx-auto max-w-page px-4 py-6 pb-24 md:pb-6">{children}</main>
      <Footer />
      <MobileTabBar />
      {site.spinWheel.enabled ? <SpinWheelPopup /> : null}
    </>
  );
}
