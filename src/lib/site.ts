import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { isDemoMode } from "@/lib/demo";
import {
  SITE_SETTING_KEYS,
  CONTENT_SETTING_KEYS,
  SITE_LINK_GROUPS,
  DEFAULT_SETTINGS,
  DEFAULT_LINKS,
  DEFAULT_HERO_SLIDES,
  siteContentSchema,
  HERO_TONES,
  type SiteSettingKey,
  type SiteLinkGroup,
  type SiteLinkItem,
  type HeroSlideItem,
  type HeroTone,
} from "@/lib/site-config";

export * from "@/lib/site-config";

/**
 * Server-side read and write of storefront copy. Until an admin saves anything,
 * the defaults from site-config.ts are shown. The first save writes every key and
 * every link. Preview mode (no DATABASE_URL) always shows the defaults.
 */

export type SiteContent = {
  settings: Record<SiteSettingKey, string>;
  /** Every group key is present (possibly empty), in sortOrder. */
  links: Record<SiteLinkGroup, SiteLinkItem[]>;
  /** Homepage carousel slides in sortOrder. Public reads return only active slides. */
  heroSlides: HeroSlideItem[];
  /** True when the values came from the database rather than the defaults. */
  fromDatabase: boolean;
};

function emptyLinks(): Record<SiteLinkGroup, SiteLinkItem[]> {
  return Object.fromEntries(SITE_LINK_GROUPS.map((g) => [g, []])) as unknown as Record<SiteLinkGroup, SiteLinkItem[]>;
}

function defaultContent(): SiteContent {
  const links = emptyLinks();
  for (const l of DEFAULT_LINKS) links[l.group].push({ ...l });
  return {
    settings: { ...DEFAULT_SETTINGS },
    links,
    heroSlides: DEFAULT_HERO_SLIDES.map((s) => ({ ...s })),
    fromDatabase: false,
  };
}

/** Public read. `includeInactive` is for the admin editor only. */
export async function loadSiteContent(opts: { includeInactive?: boolean } = {}): Promise<SiteContent> {
  if (isDemoMode) return defaultContent();

  try {
    const [settingRows, linkRows, slideRows] = await Promise.all([
      prisma.siteSetting.findMany(),
      prisma.siteLink.findMany({ orderBy: [{ group: "asc" }, { sortOrder: "asc" }] }),
      prisma.heroSlide.findMany({ orderBy: [{ sortOrder: "asc" }] }),
    ]);
    if (settingRows.length === 0 && linkRows.length === 0) return defaultContent();

    const settings = { ...DEFAULT_SETTINGS };
    for (const row of settingRows) {
      if ((SITE_SETTING_KEYS as readonly string[]).includes(row.key)) {
        settings[row.key as SiteSettingKey] = row.value;
      }
    }

    const links = emptyLinks();
    for (const row of linkRows) {
      if (!(SITE_LINK_GROUPS as readonly string[]).includes(row.group)) continue;
      if (!opts.includeInactive && !row.isActive) continue;
      links[row.group as SiteLinkGroup].push({
        id: row.id,
        group: row.group as SiteLinkGroup,
        label: row.label,
        href: row.href,
        sortOrder: row.sortOrder,
        isActive: row.isActive,
      });
    }
    const heroSlides: HeroSlideItem[] = slideRows
      .filter((row) => opts.includeInactive || row.isActive)
      .map((row) => ({
        id: row.id,
        eyebrow: row.eyebrow,
        headline: row.headline,
        body: row.body,
        ctaLabel: row.ctaLabel,
        href: row.href,
        tone: (HERO_TONES as readonly string[]).includes(row.tone) ? (row.tone as HeroTone) : "dark",
        sortOrder: row.sortOrder,
        isActive: row.isActive,
      }));

    return { settings, links, heroSlides, fromDatabase: true };
  } catch (error) {
    // Header and footer render on every page; a failed read must not take them down.
    console.error("[site] content read failed, showing defaults:", error);
    return defaultContent();
  }
}

/** Replaces all settings and links in one transaction. Callers must check admin + demo mode first. */
export async function saveSiteContent(input: z.infer<typeof siteContentSchema>) {
  const perGroup = new Map<SiteLinkGroup, number>();
  const linkRows = input.links.map((l) => {
    const sortOrder = perGroup.get(l.group) ?? 0;
    perGroup.set(l.group, sortOrder + 1);
    return { group: l.group, label: l.label, href: l.href, sortOrder, isActive: l.isActive };
  });

  await prisma.$transaction([
    // Only the storefront copy: payment and delivery settings belong to Admin > Settings.
    ...CONTENT_SETTING_KEYS.map((key) =>
      prisma.siteSetting.upsert({
        where: { key },
        create: { key, value: input.settings[key] ?? "" },
        update: { value: input.settings[key] ?? "" },
      }),
    ),
    prisma.siteLink.deleteMany({}),
    prisma.siteLink.createMany({ data: linkRows }),
    prisma.heroSlide.deleteMany({}),
    prisma.heroSlide.createMany({
      data: input.heroSlides.map((s, sortOrder) => ({
        eyebrow: s.eyebrow,
        headline: s.headline,
        body: s.body,
        ctaLabel: s.ctaLabel,
        href: s.href,
        tone: s.tone,
        sortOrder,
        isActive: s.isActive,
      })),
    }),
  ]);
}
