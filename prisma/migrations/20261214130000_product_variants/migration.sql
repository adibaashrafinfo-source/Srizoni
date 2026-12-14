-- Product options (UI-6): one option dimension per product (Size, Colour ...) with stock
-- per option. CartItem and OrderItem carry the chosen option. Import after
-- 20261214120000_product_details, in name order.

-- DropIndex
DROP INDEX `CartItem_cartId_productId_key` ON `CartItem`;

-- AlterTable
ALTER TABLE `Product` ADD COLUMN `variantOptionName` VARCHAR(40) NULL;

-- AlterTable
ALTER TABLE `OrderItem` ADD COLUMN `variantId` VARCHAR(191) NULL,
    ADD COLUMN `variantLabel` VARCHAR(120) NULL;

-- AlterTable
ALTER TABLE `CartItem` ADD COLUMN `variantId` VARCHAR(191) NULL,
    ADD COLUMN `variantKey` VARCHAR(40) NOT NULL DEFAULT '';

-- CreateTable
CREATE TABLE `ProductVariant` (
    `id` VARCHAR(191) NOT NULL,
    `productId` VARCHAR(191) NOT NULL,
    `value` VARCHAR(60) NOT NULL,
    `sku` VARCHAR(64) NULL,
    `stock` INTEGER NOT NULL DEFAULT 0,
    `sortOrder` INTEGER NOT NULL DEFAULT 0,

    INDEX `ProductVariant_productId_idx`(`productId`),
    UNIQUE INDEX `ProductVariant_productId_value_key`(`productId`, `value`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE UNIQUE INDEX `CartItem_cartId_productId_variantKey_key` ON `CartItem`(`cartId`, `productId`, `variantKey`);

-- AddForeignKey
ALTER TABLE `OrderItem` ADD CONSTRAINT `OrderItem_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `ProductVariant`(`id`) ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `CartItem` ADD CONSTRAINT `CartItem_variantId_fkey` FOREIGN KEY (`variantId`) REFERENCES `ProductVariant`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `ProductVariant` ADD CONSTRAINT `ProductVariant_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;

