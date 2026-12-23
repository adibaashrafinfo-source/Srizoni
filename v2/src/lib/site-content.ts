import { z } from "zod";
import { db } from "@/lib/db";
import { isDemo } from "@/lib/demo/mode";
import { MAX_HERO_SLIDES, MAX_SLIDE_PRODUCTS } from "@/lib/hero-limits";

const line = (max: number) => z.string().trim().min(1, "Required").max(max);

// Links the admin types in: an on-site path ("/search") or a full https address. Never "javascript:" or "//host".
const href = z.string().trim().max(200).regex(/^(\/(?!\/)|https:\/\/)\S*$/, "Use a path like /search or a full https:// link");

export const HERO_THEMES = ["navy", "orange", "green", "pink"] as const;
const slug = z.string().regex(/^[a-z0-9-]{1,200}$/, "Unknown product");
// Slides saved before products existed still load: they simply show none.
const slide = z.object({ title: line(60), subtitle: z.string().trim().max(120), cta: line(24), href, theme: z.enum(HERO_THEMES), products: z.array(slug).max(MAX_SLIDE_PRODUCTS).default([]) });
const footerLink = z.object({ label: line(40), href });
const footerColumn = z.object({ title: line(40), links: z.array(footerLink).min(1).max(8) });

export const siteContentSchema = z.object({
  announcement: z.object({
    shipBold: line(40), shipRest: line(60),
    adjustBold: line(40), adjustRest: line(60),
    appText: line(60),
    sellLabel: line(30), joinLabel: line(30),
  }),
  trust: z.object({ title: line(40), items: z.array(line(40)).length(3) }),
  payLater: z.object({ title: line(60), methods: z.array(line(14)).min(1).max(4) }),
  // Added later: rows saved before these existed still load, with the defaults below.
  hero: z.array(slide).min(1).max(MAX_HERO_SLIDES).default(() => DEFAULT_HERO),
  footer: z.array(footerColumn).min(1).max(4).default(() => DEFAULT_FOOTER),
  spinWheel: z.object({ enabled: z.boolean() }).default({ enabled: true }),
});
export type SiteContent = z.infer<typeof siteContentSchema>;
export type HeroSlide = SiteContent["hero"][number];
export type FooterColumn = SiteContent["footer"][number];

const DEFAULT_HERO: HeroSlide[] = [
  { title: "Big deals, every day", subtitle: "Lightning prices from trusted Bangladeshi sellers", cta: "Shop deals", href: "/search?sort=best-selling", theme: "orange", products: ["wireless-bluetooth-earbuds-tws-with-charging-case", "smart-watch-fitness-tracker-amoled-display", "power-bank-20000mah-fast-charging-dual-usb"] },
  { title: "Fresh fashion picks", subtitle: "Sarees, kurtis, sneakers and more for every day", cta: "Shop fashion", href: "/search?category=fashion", theme: "pink", products: ["womens-floral-georgette-saree", "womens-printed-cotton-kurti-set", "canvas-sneakers-lace-up-casual-shoes"] },
  { title: "Kitchen made easy", subtitle: "Cookware and appliances from trusted sellers", cta: "Shop kitchen", href: "/search?category=kitchen", theme: "green", products: ["blender-juicer-600w-2-jars", "non-stick-cookware-set-5pcs", "electric-kettle-1-8l-stainless-steel"] },
  { title: "Pay your way", subtitle: "bKash, Nagad or cash on delivery. Free shipping over ৳1,500", cta: "Start shopping", href: "/search", theme: "navy", products: ["gaming-wired-headphones-with-microphone", "premium-smartphone-128gb-dual-sim-6-6-inch-display", "bluetooth-party-speaker-20w-rgb-lights"] },
  { title: "Sell on Srizoni", subtitle: "Open your shop in minutes and reach customers across Bangladesh", cta: "Become a seller", href: "/sell", theme: "green", products: ["artificial-indoor-plant-with-ceramic-pot", "womens-leather-crossbody-bag", "vitamin-c-face-serum-30ml-brightening"] },
];
const DEFAULT_FOOTER: FooterColumn[] = [
  { title: "Company info", links: [["About Srizoni", "/about"], ["Careers", "/careers"], ["Sell on Srizoni", "/sell"], ["Terms of use", "/terms"], ["Privacy policy", "/privacy"]].map(([label, href]) => ({ label, href })) },
  { title: "Customer service", links: [["Return & refund policy", "/returns"], ["Shipping info", "/shipping"], ["Price adjustment", "/price-adjustment"], ["Report a problem", "/support"]].map(([label, href]) => ({ label, href })) },
  { title: "Help", links: [["Support center", "/support"], ["Track your order", "/account/orders"], ["Payment methods", "/payments"], ["Contact us", "/contact"]].map(([label, href]) => ({ label, href })) },
];

export const DEFAULT_SITE_CONTENT: SiteContent = {
  announcement: {
    shipBold: "Free shipping", shipRest: "on orders over ৳1,500",
    adjustBold: "Price adjustment", adjustRest: "within 30 days",
    appText: "Get the Srizoni App",
    sellLabel: "Sell on Srizoni", joinLabel: "Join Now",
  },
  trust: { title: "Why choose Srizoni?", items: ["Secure privacy", "Safe payments", "Delivery guarantee"] },
  payLater: { title: "Shop now, pay later with", methods: ["bKash", "Nagad", "COD"] },
  hero: DEFAULT_HERO,
  footer: DEFAULT_FOOTER,
  spinWheel: { enabled: true },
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
