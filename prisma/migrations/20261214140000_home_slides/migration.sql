-- CreateTable
CREATE TABLE `HeroSlide` (
    `id` VARCHAR(191) NOT NULL,
    `eyebrow` VARCHAR(60) NOT NULL,
    `headline` VARCHAR(120) NOT NULL,
    `body` VARCHAR(240) NOT NULL,
    `ctaLabel` VARCHAR(40) NOT NULL,
    `href` VARCHAR(191) NOT NULL,
    `tone` VARCHAR(12) NOT NULL DEFAULT 'dark',
    `sortOrder` INTEGER NOT NULL DEFAULT 0,
    `isActive` BOOLEAN NOT NULL DEFAULT true,

    INDEX `HeroSlide_isActive_sortOrder_idx`(`isActive`, `sortOrder`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;


-- Seed the four slides the storefront showed before this table existed,
-- so an existing database keeps the same hero until an admin edits it.
INSERT INTO `HeroSlide` (`id`, `eyebrow`, `headline`, `body`, `ctaLabel`, `href`, `tone`, `sortOrder`, `isActive`) VALUES
    ('seed-new-season', 'New season', 'Thousands of deals, one cart', 'Buy from hundreds of independent sellers and check out just once.', 'Shop the deals', '/#main-grid', 'dark', 0, true),
    ('seed-flash', 'Today only', 'Flash deals refreshed daily', 'Limited stock at reduced prices — when the timer ends, the price goes back.', 'See flash deals', '/#flash-deals', 'charcoal', 1, true),
    ('seed-cod', 'Pay your way', 'bKash, Nagad or cash on delivery', 'Pay when it suits you. Every order is covered by our buyer protection.', 'How it works', '/about', 'tint', 2, true),
    ('seed-vendor', 'For sellers', 'Open your store this week', 'List your products, reach new customers and get paid on a clear schedule.', 'Start selling', '/vendor/apply', 'dark', 3, true);
