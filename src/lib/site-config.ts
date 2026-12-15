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
  "home.flash.title",
  "home.banner.text",
  "home.banner.href",
  "pay.bkash.number",
  "pay.nagad.number",
  "delivery.freeOver",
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
  "about.body",
  "contact.intro",
  "contact.email",
  "contact.phone",
  "contact.whatsapp",
  "contact.address",
  "contact.hours",
] as const;
export type SiteSettingKey = (typeof SITE_SETTING_KEYS)[number];

/**
 * Settings that run the shop rather than dress it. They are edited on Admin >
 * Settings (PUT /api/admin/settings) and are left out of the storefront content
 * editor and its API, so saving one page can never overwrite the other with a
 * stale copy. Storefront code still reads them through loadSiteContent().
 */
export const PLATFORM_SETTING_KEYS = ["pay.bkash.number", "pay.nagad.number", "delivery.freeOver"] as const satisfies readonly SiteSettingKey[];
export type PlatformSettingKey = (typeof PLATFORM_SETTING_KEYS)[number];

/** The copy settings the storefront content editor owns. */
export const CONTENT_SETTING_KEYS = SITE_SETTING_KEYS.filter(
  (k): k is Exclude<SiteSettingKey, PlatformSettingKey> => !(PLATFORM_SETTING_KEYS as readonly string[]).includes(k),
);

export const SITE_SETTING_META: Record<
  SiteSettingKey,
  { label: string; kind: "text" | "long" | "url" | "link" | "money" | "email" | "phone"; max: number; group: string }
> = {
  "brand.tagline": { label: "Tagline (shown in footer)", kind: "text", max: 120, group: "Brand" },
  "home.flash.title": { label: "Flash deals heading (empty = hide the section)", kind: "text", max: 60, group: "Homepage" },
  "home.banner.text": { label: "Promo banner text (empty = hide the banner)", kind: "text", max: 160, group: "Homepage" },
  "home.banner.href": { label: "Promo banner link (path or https://)", kind: "link", max: 191, group: "Homepage" },
  "pay.bkash.number": { label: "bKash number customers pay to (empty = hide bKash instructions)", kind: "text", max: 20, group: "Payments" },
  "pay.nagad.number": { label: "Nagad number customers pay to (empty = hide Nagad instructions)", kind: "text", max: 20, group: "Payments" },
  "delivery.freeOver": { label: "Free delivery when the order reaches this amount, in Taka (empty = delivery is never free)", kind: "money", max: 10, group: "Delivery" },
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
  "about.body": { label: "About us page text (a blank line starts a new paragraph)", kind: "long", max: 4000, group: "About page" },
  "contact.intro": { label: "Contact page intro (empty = hide)", kind: "long", max: 500, group: "Contact page" },
  "contact.email": { label: "Support email (empty = hide)", kind: "email", max: 191, group: "Contact page" },
  "contact.phone": { label: "Support phone number (empty = hide)", kind: "phone", max: 30, group: "Contact page" },
  "contact.whatsapp": { label: "WhatsApp number (empty = hide)", kind: "phone", max: 30, group: "Contact page" },
  "contact.address": { label: "Office address (empty = hide)", kind: "long", max: 300, group: "Contact page" },
  "contact.hours": { label: "Support hours, for example Sat-Thu 10am-6pm (empty = hide)", kind: "text", max: 120, group: "Contact page" },
};

// ---------------------------------------------------------------------------
// Homepage hero carousel slides (table HeroSlide)
// ---------------------------------------------------------------------------

export const HERO_TONES = ["dark", "charcoal", "tint"] as const;
export type HeroTone = (typeof HERO_TONES)[number];
export const HERO_TONE_LABELS: Record<HeroTone, string> = {
  dark: "Black",
  charcoal: "Charcoal",
  tint: "Light tint",
};
export const HERO_SLIDE_MAX = 8;

export type HeroSlideItem = {
  id?: string;
  eyebrow: string;
  headline: string;
  body: string;
  ctaLabel: string;
  href: string;
  tone: HeroTone;
  sortOrder: number;
  isActive: boolean;
};

// Shown until an admin saves slides. Same copy the carousel used before it was editable.
export const DEFAULT_HERO_SLIDES: HeroSlideItem[] = [
  { eyebrow: "New season", headline: "Thousands of deals, one cart", body: "Buy from hundreds of independent sellers and check out just once.", ctaLabel: "Shop the deals", href: "/#main-grid", tone: "dark", sortOrder: 0, isActive: true },
  { eyebrow: "Today only", headline: "Flash deals refreshed daily", body: "Limited stock at reduced prices — when the timer ends, the price goes back.", ctaLabel: "See flash deals", href: "/#flash-deals", tone: "charcoal", sortOrder: 1, isActive: true },
  { eyebrow: "Pay your way", headline: "bKash, Nagad or cash on delivery", body: "Pay when it suits you. Every order is covered by our buyer protection.", ctaLabel: "How it works", href: "/about", tone: "tint", sortOrder: 2, isActive: true },
  { eyebrow: "For sellers", headline: "Open your store this week", body: "List your products, reach new customers and get paid on a clear schedule.", ctaLabel: "Start selling", href: "/vendor/apply", tone: "dark", sortOrder: 3, isActive: true },
];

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
  "home.flash.title": "Flash Deals",
  "home.banner.text": "",
  "home.banner.href": "/vendor/apply",
  "pay.bkash.number": "",
  "pay.nagad.number": "",
  "delivery.freeOver": "",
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
  // Only says what the shop already tells shoppers elsewhere (footer trust row, checkout). The owner replaces it in /admin/content.
  "about.body":
    "Srizoni.com is an online marketplace where many independent stores sell in one place. You fill one cart with products from different stores and check out once.\n\nEvery store is reviewed and approved before it can sell. You can pay with bKash, Nagad or cash on delivery, and your order is delivered by tracked courier.\n\nWant to sell with us? Apply to open your store from the Become a seller link.",
  // Contact details are left empty on purpose: the owner must enter the real ones.
  "contact.intro": "",
  "contact.email": "",
  "contact.phone": "",
  "contact.whatsapp": "",
  "contact.address": "",
  "contact.hours": "",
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

// A path or https link, or empty. Used where the value becomes an href.
const linkOrEmpty = z
  .string()
  .trim()
  .max(191)
  .refine((v) => v === "" || /^\/[^\s]*$/.test(v) || /^https:\/\/\S+$/.test(v), {
    message: "Use a path starting with / (for example /about) or a full https:// link, or leave empty to hide it.",
  });

const emailOrEmpty = z
  .string()
  .trim()
  .max(191)
  .refine((v) => v === "" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), { message: "Enter a valid email, or leave empty to hide it." });

// Digits with optional + (country code), spaces and dashes: 01712345678, +880 1712-345678, 02-55012345.
const phoneOrEmpty = z
  .string()
  .trim()
  .max(30)
  .refine((v) => v === "" || (/^\+?[\d\s-]+$/.test(v) && v.replace(/\D/g, "").length >= 6 && v.replace(/\D/g, "").length <= 15), {
    message: "Enter a phone number like 01712345678, or leave empty to hide it.",
  });

// A Taka amount like 1500 or 1500.50, or empty.
export const moneyOrEmpty = z
  .string()
  .trim()
  .max(10)
  .refine((v) => v === "" || /^\d{1,7}(\.\d{1,2})?$/.test(v), { message: "Enter an amount like 1500, or leave empty." });

const settingsShape = Object.fromEntries(
  CONTENT_SETTING_KEYS.map((key) => {
    const meta = SITE_SETTING_META[key];
    const field =
      meta.kind === "url"
        ? urlOrEmpty
        : meta.kind === "link"
          ? linkOrEmpty
          : meta.kind === "money"
            ? moneyOrEmpty
            : meta.kind === "email"
              ? emailOrEmpty
              : meta.kind === "phone"
                ? phoneOrEmpty
                : z.string().trim().max(meta.max);
    return [key, field];
  }),
) as unknown as Record<(typeof CONTENT_SETTING_KEYS)[number], z.ZodTypeAny>;

const heroSlideSchema = z.object({
  eyebrow: z.string().trim().min(1).max(60),
  headline: z.string().trim().min(1).max(120),
  body: z.string().trim().min(1).max(240),
  ctaLabel: z.string().trim().min(1).max(40),
  href: hrefSchema,
  tone: z.enum(HERO_TONES),
  isActive: z.boolean().default(true),
});

export const siteContentSchema = z.object({
  settings: z.object(settingsShape),
  heroSlides: z.array(heroSlideSchema).max(HERO_SLIDE_MAX),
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

