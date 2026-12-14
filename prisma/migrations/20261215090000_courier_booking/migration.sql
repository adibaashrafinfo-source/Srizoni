-- AlterTable
ALTER TABLE `CourierBooking` ADD COLUMN `codAmount` DECIMAL(10, 2) NOT NULL DEFAULT 0,
    ADD COLUMN `courierStatus` VARCHAR(60) NULL,
    ADD COLUMN `lastError` VARCHAR(255) NULL,
    ADD COLUMN `syncedAt` DATETIME(3) NULL,
    ADD COLUMN `trackingCode` VARCHAR(64) NULL,
    ADD COLUMN `updatedAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    ADD COLUMN `vendorId` VARCHAR(191) NOT NULL,
    MODIFY `provider` VARCHAR(191) NOT NULL DEFAULT 'steadfast';

-- CreateIndex
CREATE INDEX `CourierBooking_status_idx` ON `CourierBooking`(`status`);

-- CreateIndex
CREATE UNIQUE INDEX `CourierBooking_orderId_vendorId_key` ON `CourierBooking`(`orderId`, `vendorId`);

-- AddForeignKey
ALTER TABLE `CourierBooking` ADD CONSTRAINT `CourierBooking_vendorId_fkey` FOREIGN KEY (`vendorId`) REFERENCES `Vendor`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

