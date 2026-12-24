import { requireAdmin } from "@/lib/guard";
import SiteContentForm from "@/components/portal/SiteContentForm";
import { DEFAULT_SITE_CONTENT, getSiteContent } from "@/lib/site-content";

export const metadata = { title: "Storefront content" };
export const dynamic = "force-dynamic";

export default async function AdminSite() {
  await requireAdmin(); // layouts are not a security boundary: an RSC request can render this page without the layout
  const content = await getSiteContent();
  return (
    <div>
      <h1 className="mb-1 text-[24px] font-extrabold tracking-tight text-dash-ink">Storefront content</h1>
      <p className="mb-4 text-[13px] text-dash-muted">Edit the home banner, announcement bar, trust bar, pay-later banner and footer links. Changes show on the shop straight away.</p>
      <SiteContentForm initial={content} defaults={DEFAULT_SITE_CONTENT} />
    </div>
  );
}
