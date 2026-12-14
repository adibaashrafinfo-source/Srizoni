import { z } from "zod";

/**
 * Pure configuration for storefront copy: keys, labels, defaults and the
 * validation schema. No database imports here — this file is also imported by
 * the client-side admin editor.
 *
 * Two kinds of content:
 *   - settings: one text value per key (tagline, trust lines, social URLs …)
 *   - links:    ordered lists per group (promo bar, header utility, footer columns)
 */

export const SITE_SETTING_KEYS = [
  "brand.tagline",
  "trust.1.title", "trust.1.body",
  "trust.2.title", "trust.2.body",
  "trust.3.title", "trust.3.body",
  "trust.4.title", "trust.4.body",
  "footer.payments",
  "footer.copyright",
  "social.facebook",
  "social.instagram",
  "social.youtube",
  "social.tiktok",
  "app.android",
  "app.ios",
] as const;
export type SiteSettingKey = (typeof SITE_SETTING_KEYS)[number];

export const SITE_SETTING_META: Record<
  SiteSettingKey,
  { label: string; kind: "text" | "long" | "url"; max: number; group: string }
> = {
  "brand.tagline": { label: "Tagline (shown in footer)", kind: "text", max: 120, group: "Brand" },
  "trust.1.title": { label: "Trust item 1 — title", kind: "text", max: 60, group: "Footer trust row" },
  "trust.1.body": { label: "Trust item 1 — text", kind: "long", max: 240, group: "Footer trust row" },
  "trust.2.title": { label: "Trust item 2 — title", kind: "text", max: 60, group: "Footer trust row" },
  "trust.2.body": { label: "Trust item 2 — text", kind: "long", max: 240, group: "Footer trust row" },
  "trust.3.title": { label: "Trust item 3 — title", kind: "text", max: 60, group: "Footer trust row" },
  "trust.3.body": { label: "Trust item 3 — text", kind: "long", max: 240, group: "Footer trust row" },
  "trust.4.title": { label: "Trust item 4 — title", kind: "text", max: 60, group: "Footer trust row" },
  "trust.4.body": { label: "Trust item 4 — text", kind: "long", max: 240, group: "Footer trust row" },
  "footer.payments": { label: "Payment methods (comma separated)", kind: "text", max: 200, group: "Footer bottom" },
  "footer.copyright": { label: "Legal name shown after ©", kind: "text", max: 120, group: "Footer bottom" },
  "social.facebook": { label: "Facebook page URL (empty = hidden)", kind: "url", max: 191, group: "Social" },
  "social.instagram": { label: "Instagram URL (empty = hidden)", kind: "url", max: 191, group: "Social" },
  "social.youtube": { label: "YouTube URL (empty = hidden)", kind: "url", max: 191, group: "Social" },
  "social.tiktok": { label: "TikTok URL (empty = hidden)", kind: "url", max: 191, group: "Social" },
  "app.android": { label: "Android app link (empty = hidden)", kind: "url", max: 191, group: "App" },
  "app.ios": { label: "iOS app link (empty = hidden)", kind: "url", max: 191, group: "App" },
};

export const SITE_LINK_GROUPS = [
  "header-promo",
  "header-utility",
  "footer-company",
  "footer-customer",
  "footer-help",
] as const;
export type SiteLinkGroup = (typeof SITE_LINK_GROUPS)[number];

export const SITE_LINK_GROUP_LABELS: Record<SiteLinkGroup, string> = {
  "header-promo": "Header promo bar (top strip)",
  "header-utility": "Header utility links (right of category row)",
  "footer-company": "Footer column — Company",
  "footer-customer": "Footer column — Customer service",
  "footer-help": "Footer column — Help",
};

export type SiteLinkItem = { id?: string; group: SiteLinkGroup; label: string; href: string; sortOrder: number; isActive: boolean };

// Default copy — placeholder wording written for this brand. Replace in /admin/content.
export const DEFAULT_SETTINGS: Record<SiteSettingKey, string> = {
  "brand.tagline": "Smart shopping. Better living.",
  "trust.1.title": "Secure payment",
  "trust.1.body": "Payments are checked before an order is confirmed.",
  "trust.2.title": "Buyer protection",
  "trust.2.body": "Item not as described? Report it within 7 days of delivery.",
  "trust.3.title": "Verified sellers",
  "trust.3.body": "Every store is reviewed and approved before it can sell.",
  "trust.4.title": "Nationwide delivery",
  "trust.4.body": "Tracked courier delivery, with cash on delivery available.",
  "footer.payments": "bKash, Nagad, Cash on Delivery",
  "footer.copyright": "Srizoni.com. All rights reserved.",
  "social.facebook": "",
  "social.instagram": "",
  "social.youtube": "",
  "social.tiktok": "",
  "app.android": "",
  "app.ios": "",
};

export const DEFAULT_LINKS: SiteLinkItem[] = [
  { group: "header-promo", label: "Cash on delivery available", href: "/checkout", sortOrder: 0, isActive: true },
  { group: "header-promo", label: "Pay with bKash or Nagad", href: "/checkout", sortOrder: 1, isActive: true },
  { group: "header-promo", label: "Verified sellers only", href: "/about", sortOrder: 2, isActive: true },
  { group: "header-utility", label: "Sell on Srizoni", href: "/vendor/apply", sortOrder: 0, isActive: true },
  { group: "header-utility", label: "Help", href: "/contact", sortOrder: 1, isActive: true },
  { group: "footer-company", label: "About us", href: "/about", sortOrder: 0, isActive: true },
  { group: "footer-company", label: "Become a seller", href: "/vendor/apply", sortOrder: 1, isActive: true },
  { group: "footer-company", label: "Terms and conditions", href: "/terms", sortOrder: 2, isActive: true },
  { group: "footer-customer", label: "Contact us", href: "/contact", sortOrder: 0, isActive: true },
  { group: "footer-customer", label: "Terms and conditions", href: "/terms", sortOrder: 1, isActive: true },
  { group: "footer-help", label: "Help centre", href: "/contact", sortOrder: 0, isActive: true },
  { group: "footer-help", label: "Seller guide", href: "/vendor/apply", sortOrder: 1, isActive: true },
];

// ---------------------------------------------------------------------------
// Validation for PUT /api/admin/site
// ---------------------------------------------------------------------------

const hrefSchema = z
  .string()
  .trim()
  .min(1)
  .max(191)
  .refine((v) => /^\/[^\s]*$/.test(v) || /^https?:\/\/\S+$/.test(v), {
    message: "Use a path starting with / (for example /about) or a full https:// link.",
  });

const urlOrEmpty = z
  .string()
  .trim()
  .max(191)
  .refine((v) => v === "" || /^https:\/\/\S+$/.test(v), { message: "Use a full https:// link, or leave empty to hide it." });

const settingsShape = Object.fromEntries(
  SITE_SETTING_KEYS.map((key) => {
    const meta = SITE_SETTING_META[key];
    const field = meta.kind === "url" ? urlOrEmpty : z.string().trim().max(meta.max);
    return [key, field];
  }),
) as unknown as Record<SiteSettingKey, z.ZodTypeAny>;

export const siteContentSchema = z.object({
  settings: z.object(settingsShape),
  links: z
    .array(
      z.object({
        group: z.enum(SITE_LINK_GROUPS),
        label: z.string().trim().min(1).max(80),
        href: hrefSchema,
        isActive: z.boolean().default(true),
      }),
    )
    .max(80),
});

