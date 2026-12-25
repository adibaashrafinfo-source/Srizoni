import Link from "next/link";
import StaticPage from "@/components/static/StaticPage";
import { GUIDES } from "@/lib/guides";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Buying guides", description: "Short, practical guides for shopping online in Bangladesh: paying safely, power banks, fast chargers and finding your clothes size.", path: "/guides" });

export default function GuidesPage() {
  return (
    <StaticPage title="Buying guides" intro="Short, practical advice to read before you order.">
      {GUIDES.map((g) => (
        <section key={g.slug} className="border-t border-[#eee] pt-1">
          <h2><Link href={`/guides/${g.slug}`} className="underline-offset-4 hover:underline">{g.title}</Link></h2>
          <p className="mt-1">{g.intro}</p>
        </section>
      ))}
    </StaticPage>
  );
}
