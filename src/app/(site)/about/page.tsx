import StaticPage from "@/components/static/StaticPage";
import { loadSiteContent } from "@/lib/site";
import { paragraphs } from "@/lib/contact";

// The text is edited by the admin: Admin > Storefront content > About page.
export const dynamic = "force-dynamic";
export const metadata = { title: "About us" };

export default async function AboutPage() {
  const { settings } = await loadSiteContent();
  const text = paragraphs(settings["about.body"]);
  return (
    <StaticPage title="About us">
      {text.length > 0 ? text.map((p, i) => <p key={i} className="static-page__text">{p}</p>) : <p>This page is being prepared. Check back soon.</p>}
    </StaticPage>
  );
}
