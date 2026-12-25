import Link from "next/link";
import { notFound } from "next/navigation";
import JsonLd from "@/components/seo/JsonLd";
import StaticPage from "@/components/static/StaticPage";
import { GUIDES, guideBySlug } from "@/lib/guides";
import { articleLd, breadcrumbLd, pageMeta } from "@/lib/seo";

export function generateMetadata({ params }: { params: { slug: string } }) {
  const g = guideBySlug(params.slug);
  return g ? pageMeta({ title: g.title, description: g.description, path: `/guides/${g.slug}` }) : { title: "Not found" };
}

export default function GuidePage({ params }: { params: { slug: string } }) {
  const g = guideBySlug(params.slug);
  if (!g) notFound();
  const updated = new Date(g.updated).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <StaticPage title={g.title} intro={g.intro}>
      <JsonLd data={articleLd(g)} />
      <JsonLd data={breadcrumbLd([{ name: "Home", path: "/" }, { name: "Buying guides", path: "/guides" }, { name: g.title, path: `/guides/${g.slug}` }])} />
      <p className="text-[14px] text-srizoni-muted">By the Srizoni team · Updated <time dateTime={g.updated}>{updated}</time></p>
      {g.body}
      <h2>More guides</h2>
      <ul>{GUIDES.filter((x) => x.slug !== g.slug).map((x) => <li key={x.slug}><Link href={`/guides/${x.slug}`}>{x.title}</Link></li>)}</ul>
    </StaticPage>
  );
}
