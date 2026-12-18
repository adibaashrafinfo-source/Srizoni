import SiteContentForm from "@/components/portal/SiteContentForm";
import { DEFAULT_SITE_CONTENT, getSiteContent } from "@/lib/site-content";

export const metadata = { title: "Storefront text" };
export const dynamic = "force-dynamic";

export default async function AdminSite() {
  const content = await getSiteContent();
  return (
    <div>
      <h1 className="mb-1 text-[22px] font-extrabold text-srizoni-navy">Storefront text</h1>
      <p className="mb-4 text-[13px] text-srizoni-muted">Edit the wording of the announcement bar, trust bar and pay-later banner. Changes show on the shop straight away.</p>
      <SiteContentForm initial={content} defaults={DEFAULT_SITE_CONTENT} />
    </div>
  );
}
