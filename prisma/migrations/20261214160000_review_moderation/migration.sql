-- Reviews (UI-12): admin can hide a review, a customer can edit theirs, and a
-- customer has at most one review per product.
--
-- Nothing in the app could write a review before this release, so the table is
-- normally empty. If you added reviews by hand and the unique index below fails
-- with "Duplicate entry", delete the extra rows for that product and customer and
-- import this file again.

-- AlterTable
ALTER TABLE `Review` ADD COLUMN `editedAt` DATETIME(3) NULL,
    ADD COLUMN `isHidden` BOOLEAN NOT NULL DEFAULT false;

-- CreateIndex
CREATE INDEX `Review_isHidden_createdAt_idx` ON `Review`(`isHidden`, `createdAt`);

-- CreateIndex
CREATE UNIQUE INDEX `Review_productId_customerId_key` ON `Review`(`productId`, `customerId`);
