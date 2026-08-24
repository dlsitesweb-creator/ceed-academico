CREATE TABLE `academic_settings` (
	`id` int NOT NULL,
	`reportCardDownloadEnabled` boolean NOT NULL DEFAULT false,
	`updatedBy` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `academic_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `report_card_exports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`protocol` varchar(48) NOT NULL,
	`studentId` int NOT NULL,
	`classId` int NOT NULL,
	`snapshotJson` text NOT NULL,
	`snapshotHash` varchar(128) NOT NULL,
	`verificationCode` varchar(128) NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `report_card_exports_id` PRIMARY KEY(`id`),
	CONSTRAINT `report_card_exports_protocol_unique` UNIQUE(`protocol`),
	CONSTRAINT `report_card_exports_verificationCode_unique` UNIQUE(`verificationCode`)
);
--> statement-breakpoint
ALTER TABLE `class_materials` ADD `dueAt` timestamp;--> statement-breakpoint
ALTER TABLE `grades` ADD `notes` varchar(500);--> statement-breakpoint
ALTER TABLE `academic_settings` ADD CONSTRAINT `academic_settings_updatedBy_users_id_fk` FOREIGN KEY (`updatedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `report_card_exports` ADD CONSTRAINT `report_card_exports_studentId_users_id_fk` FOREIGN KEY (`studentId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `report_card_exports` ADD CONSTRAINT `report_card_exports_classId_school_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `school_classes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `report_card_exports_student_idx` ON `report_card_exports` (`studentId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `report_card_exports_class_idx` ON `report_card_exports` (`classId`);