-- AlterTable
ALTER TABLE `Project` ADD COLUMN `projectType` ENUM('GRADUATED', 'INNOVATION') NOT NULL DEFAULT 'INNOVATION';

-- CreateIndex
CREATE INDEX `Project_projectType_idx` ON `Project`(`projectType`);
