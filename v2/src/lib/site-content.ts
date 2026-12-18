import { z } from "zod";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";

const line = (max: number) => z.string().trim().min(1, "Required").max(max);

export const siteContentSchema = z.object({
  announcement: z.object({
    shipBold: line(40), shipRest: line(60),
    adjustBold: line(40), adjustRest: line(60),
    appText: line(60),
    sellLabel: line(30), joinLabel: line(30),
  }),
  trust: z.object({ title: line(40), items: z.array(line(40)).length(3) }),
  payLater: z.object({ title: line(60), methods: z.array(line(14)).min(1).max(4) }),
});
export type SiteContent = z.infer<typeof siteContentSchema>;

export const DEFAULT_SITE_CONTENT: SiteContent = {
  announcement: {
    shipBold: "Free shipping", shipRest: "on orders over ৳1,500",
    adjustBold: "Price adjustment", adjustRest: "within 30 days",
    appText: "Get the Srizoni App",
    sellLabel: "Sell on Srizoni", joinLabel: "Join Now",
  },
  trust: { title: "Why choose Srizoni?", items: ["Secure privacy", "Safe payments", "Delivery guarantee"] },
  payLater: { title: "Shop now, pay later with", methods: ["bKash", "Nagad", "COD"] },
};

const KEY = "storefront";

/** Storefront copy: admin overrides from the database, falling back to the built-in defaults (also in design-preview mode). */
export async function getSiteContent(): Promise<SiteContent> {
  if (isDemo) return DEFAULT_SITE_CONTENT;
  try {
    const row = await db.siteSetting.findUnique({ where: { key: KEY } });
    const parsed = siteContentSchema.safeParse(row?.value);
    return parsed.success ? parsed.data : DEFAULT_SITE_CONTENT;
  } catch {
    return DEFAULT_SITE_CONTENT; // table missing or database unavailable: never break the storefront over copy
  }
}

export async function saveSiteContent(c: SiteContent) {
  await db.siteSetting.upsert({ where: { key: KEY }, create: { key: KEY, value: c }, update: { value: c } });
}
export async function resetSiteContent() {
  await db.siteSetting.deleteMany({ where: { key: KEY } });
}
