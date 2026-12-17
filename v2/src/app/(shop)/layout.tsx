import AnnouncementBar from "@/components/layout/AnnouncementBar";
import Header from "@/components/layout/Header";
import TrustBar from "@/components/layout/TrustBar";
import MobileTabBar from "@/components/layout/MobileTabBar";
import Footer from "@/components/layout/Footer";
import { listTopCategories } from "@/lib/products";

export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const categories = await listTopCategories();
  return (
    <>
      <AnnouncementBar />
      <Header categories={categories} />
      <TrustBar />
      <main className="mx-auto max-w-page px-4 py-6 pb-24 md:pb-6">{children}</main>
      <Footer />
      <MobileTabBar />
    </>
  );
}
