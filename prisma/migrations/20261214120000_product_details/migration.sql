-- Product detail options (UI-4): condition, badges, shipping, return and warranty terms, specifications.
-- Import in phpMyAdmin after the three earlier migrations, in name order.

-- AlterTable
ALTER TABLE `Product` ADD COLUMN `badges` JSON NULL,
    ADD COLUMN `condition` ENUM('NEW', 'USED', 'REFURBISHED') NOT NULL DEFAULT 'NEW',
    ADD COLUMN `deliveryMaxDays` INTEGER NOT NULL DEFAULT 5,
    ADD COLUMN `deliveryMinDays` INTEGER NOT NULL DEFAULT 3,
    ADD COLUMN `returnDays` INTEGER NOT NULL DEFAULT 7,
    ADD COLUMN `shippingFee` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `warrantyText` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `ProductSpec` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `label` VARCHAR(80) NOT NULL,
    `value` VARCHAR(191) NOT NULL,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `ProductSpec_productId_idx`(`productId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `ProductSpec` ADD CONSTRAINT `ProductSpec_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

