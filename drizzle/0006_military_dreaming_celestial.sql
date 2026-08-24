CREATE TABLE `institutional_documents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`protocol` varchar(48) NOT NULL,
	`documentType` enum('advertencia','suspensao','uso_imagem','ocorrencia','declaracao','autorizacao_saida','ata','compromisso') NOT NULL,
	`title` varchar(180) NOT NULL,
	`recipientName` varchar(240) NOT NULL,
	`guardianName` varchar(240),
	`className` varchar(180),
	`issueDate` date NOT NULL,
	`eventDate` date,
	`place` varchar(180),
	`issuerName` varchar(240) NOT NULL,
	`subject` varchar(240) NOT NULL,
	`facts` text NOT NULL,
	`legalBasis` text,
	`actionText` text,
	`startDate` date,
	`endInfo` varchar(240),
	`notes` text,
	`snapshotJson` text NOT NULL,
	`snapshotHash` varchar(128) NOT NULL,
	`verificationCode` varchar(128) NOT NULL,
	`createdBy` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `institutional_documents_id` PRIMARY KEY(`id`),
	CONSTRAINT `institutional_documents_protocol_unique` UNIQUE(`protocol`),
	CONSTRAINT `institutional_documents_verificationCode_unique` UNIQUE(`verificationCode`)
);
--> statement-breakpoint
ALTER TABLE `institutional_documents` ADD CONSTRAINT `institutional_documents_createdBy_users_id_fk` FOREIGN KEY (`createdBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `institutional_documents_created_idx` ON `institutional_documents` (`createdAt`);--> statement-breakpoint
CREATE INDEX `institutional_documents_creator_idx` ON `institutional_documents` (`createdBy`);