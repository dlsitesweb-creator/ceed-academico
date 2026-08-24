CREATE TABLE `support_quick_replies` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(120) NOT NULL,
	`content` varchar(1200) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdBy` int NOT NULL,
	`updatedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `support_quick_replies_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `support_quick_replies` ADD CONSTRAINT `support_quick_replies_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_quick_replies` ADD CONSTRAINT `support_quick_replies_updatedBy_users_id_fk` FOREIGN KEY (`updatedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `support_quick_replies_active_idx` ON `support_quick_replies` (`isActive`);--> statement-breakpoint
CREATE INDEX `support_quick_replies_creator_idx` ON `support_quick_replies` (`createdBy`);