import { GUIDES } from "@/lib/guides";
import { INFO_GROUPS } from "@/lib/info-links";
import { FREE_SHIPPING_OVER, SHIPPING_FEE } from "@/lib/pricing";
import { listTopCategories } from "@/lib/products";
import { RETURN_WINDOW_DAYS } from "@/lib/returns";
import { abs, catalogueIsReal, categoryPath } from "@/lib/seo";

export const dynamic = "force-dynamic";

/** GET /llms.txt — a short plain-text guide to the site for AI assistants (llmstxt.org). Facts come from the code, like the info pages. */
export async function GET() {
  const taka = (n: number) => `BDT ${n.toLocaleString("en-IN")}`;
  const categories = catalogueIsReal ? await listTopCategories() : [];
  const text = [
    "# Srizoni",
    "",
    "> Srizoni (srizoni.com) is a Bangladeshi online marketplace: many independent sellers, one cart and one checkout.",
    "",
    `- Delivery: across Bangladesh. ${taka(SHIPPING_FEE)} per order, free on orders of ${taka(FREE_SHIPPING_OVER)} or more. Usually 2-3 days in Dhaka and 3-5 days elsewhere.`,
    "- Payment: cash on delivery, bKash and Nagad.",
    `- Returns: within ${RETURN_WINDOW_DAYS} days of delivery.`,
    "- Sellers: every shop is approved by Srizoni before it can sell. Opening a shop is free; Srizoni takes a commission on completed sales.",
    ...INFO_GROUPS.flatMap((g) => ["", `## ${g.title}`, "", ...g.links.map((l) => `- [${l.label}](${abs(l.href)})`)]),
    "", "## Buying guides", "", ...GUIDES.map((g) => `- [${g.title}](${abs(`/guides/${g.slug}`)}): ${g.description}`),
    ...(categories.length ? ["", "## Categories", "", ...categories.map((c) => `- [${c.name}](${abs(categoryPath(c.slug))})`)] : []),
    "",
  ].join("\n");
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
