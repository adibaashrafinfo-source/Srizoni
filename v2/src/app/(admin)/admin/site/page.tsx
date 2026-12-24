import { requireAdmin } from "@/lib/guard";
import SiteContentForm from "@/components/portal/SiteContentForm";
import PageHeader from "@/components/dash/PageHeader";
import { DEFAULT_SITE_CONTENT, getSiteContent } from "@/lib/site-content";

export const metadata = { title: "Storefront content" };
export const dynamic = "force-dynamic";

export default async function AdminSite() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const content = await getSiteContent();
  return (
    <div>
      <PageHeader title="Storefront content" description="Edit the home banner, announcement bar, trust bar, pay-later banner and footer links. Changes show on the shop straight away." />
      <SiteContentForm initial={content} defaults={DEFAULT_SITE_CONTENT} />
    </div>
  );
}
