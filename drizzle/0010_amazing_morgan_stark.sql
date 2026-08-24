CREATE TABLE `support_message_attachments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`messageId` int NOT NULL,
	`storageKey` varchar(512) NOT NULL,
	`originalName` varchar(255) NOT NULL,
	`mimeType` varchar(180) NOT NULL,
	`fileSize` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `support_message_attachments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `system_settings` (
	`id` int NOT NULL,
	`maintenanceEnabled` boolean NOT NULL DEFAULT false,
	`maintenanceMessage` varchar(1000),
	`updatedBy` int,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `system_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `user_notifications` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`type` enum('nova_atividade','nova_nota','novo_material','resposta_secretaria') NOT NULL,
	`title` varchar(180) NOT NULL,
	`message` varchar(500) NOT NULL,
	`targetPath` varchar(512),
	`entityType` varchar(120),
	`entityId` int,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `user_notifications_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `support_messages` MODIFY COLUMN `body` text;--> statement-breakpoint
ALTER TABLE `support_tickets` ADD `category` enum('academico','financeiro','documentacao','acesso','pedagogico','outro') DEFAULT 'outro' NOT NULL;--> statement-breakpoint
ALTER TABLE `support_message_attachments` ADD CONSTRAINT `support_message_attachments_messageId_support_messages_id_fk` FOREIGN KEY (`messageId`) REFERENCES `support_messages`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `system_settings` ADD CONSTRAINT `system_settings_updatedBy_users_id_fk` FOREIGN KEY (`updatedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `user_notifications` ADD CONSTRAINT `user_notifications_userId_users_id_fk` FOREIGN KEY (`userId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `support_message_attachments_message_idx` ON `support_message_attachments` (`messageId`);--> statement-breakpoint
CREATE INDEX `user_notifications_user_read_idx` ON `user_notifications` (`userId`,`readAt`,`createdAt`);--> statement-breakpoint
CREATE INDEX `support_tickets_category_idx` ON `support_tickets` (`category`,`status`);