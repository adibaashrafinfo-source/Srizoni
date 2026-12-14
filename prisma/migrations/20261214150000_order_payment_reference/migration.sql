-- AlterTable
ALTER TABLE `Order` ADD COLUMN `paymentReference` VARCHAR(40) NULL,
    ADD COLUMN `paymentSender` VARCHAR(20) NULL;

