CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`actorId` int,
	`eventType` varchar(120) NOT NULL,
	`entityType` varchar(120) NOT NULL,
	`entityId` int,
	`metadataJson` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `class_materials` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(180) NOT NULL,
	`description` text,
	`classId` int NOT NULL,
	`subjectId` int,
	`authorId` int NOT NULL,
	`category` enum('licao','atividade','comunicado','apoio','outro') NOT NULL DEFAULT 'outro',
	`storageKey` varchar(512) NOT NULL,
	`originalName` varchar(255) NOT NULL,
	`mimeType` varchar(180) NOT NULL,
	`fileSize` int NOT NULL,
	`isPublished` boolean NOT NULL DEFAULT false,
	`publishedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `class_materials_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `conversation_exports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticketId` int NOT NULL,
	`exportedBy` int NOT NULL,
	`snapshotHash` varchar(128) NOT NULL,
	`verificationCode` varchar(128) NOT NULL,
	`exportedAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `conversation_exports_id` PRIMARY KEY(`id`),
	CONSTRAINT `conversation_exports_verificationCode_unique` UNIQUE(`verificationCode`)
);
--> statement-breakpoint
CREATE TABLE `online_assessment_answers` (
	`id` int AUTO_INCREMENT NOT NULL,
	`attemptId` int NOT NULL,
	`questionId` int NOT NULL,
	`answerText` text,
	`automaticCorrect` boolean,
	`manualScore` decimal(6,2),
	`feedback` text,
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `online_assessment_answers_id` PRIMARY KEY(`id`),
	CONSTRAINT `online_answer_attempt_question_unique` UNIQUE(`attemptId`,`questionId`)
);
--> statement-breakpoint
CREATE TABLE `online_assessment_attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assessmentId` int NOT NULL,
	`studentId` int NOT NULL,
	`classId` int NOT NULL,
	`startedAt` timestamp NOT NULL,
	`deadlineAt` timestamp NOT NULL,
	`submittedAt` timestamp,
	`status` enum('em_andamento','enviada','expirada','corrigida') NOT NULL DEFAULT 'em_andamento',
	`automaticScore` decimal(6,2),
	`manualScore` decimal(6,2),
	`finalScore` decimal(6,2),
	`reviewedBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `online_assessment_attempts_id` PRIMARY KEY(`id`),
	CONSTRAINT `online_attempt_student_assessment_unique` UNIQUE(`assessmentId`,`studentId`)
);
--> statement-breakpoint
CREATE TABLE `online_assessment_questions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`assessmentId` int NOT NULL,
	`questionType` enum('multipla_escolha','resposta_curta','dissertativa') NOT NULL,
	`prompt` text NOT NULL,
	`optionsJson` text,
	`answerKey` text,
	`weight` decimal(6,2) NOT NULL DEFAULT '1.00',
	`position` int NOT NULL,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `online_assessment_questions_id` PRIMARY KEY(`id`),
	CONSTRAINT `online_question_position_unique` UNIQUE(`assessmentId`,`position`)
);
--> statement-breakpoint
CREATE TABLE `online_assessments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(180) NOT NULL,
	`instructions` text NOT NULL,
	`classId` int NOT NULL,
	`subjectId` int NOT NULL,
	`authorId` int NOT NULL,
	`opensAt` timestamp NOT NULL,
	`closesAt` timestamp NOT NULL,
	`durationMinutes` int NOT NULL,
	`maximumScore` decimal(6,2) NOT NULL DEFAULT '10.00',
	`isPublished` boolean NOT NULL DEFAULT false,
	`publishedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `online_assessments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `support_messages` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticketId` int NOT NULL,
	`senderId` int NOT NULL,
	`body` text NOT NULL,
	`readAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `support_messages_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `support_ratings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ticketId` int NOT NULL,
	`studentId` int NOT NULL,
	`score` int NOT NULL,
	`comment` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `support_ratings_id` PRIMARY KEY(`id`),
	CONSTRAINT `support_ratings_ticketId_unique` UNIQUE(`ticketId`)
);
--> statement-breakpoint
CREATE TABLE `support_tickets` (
	`id` int AUTO_INCREMENT NOT NULL,
	`protocol` varchar(32) NOT NULL,
	`studentId` int NOT NULL,
	`classId` int,
	`subject` varchar(180) NOT NULL,
	`status` enum('aberto','em_atendimento','encerrado') NOT NULL DEFAULT 'aberto',
	`assignedSecretaryId` int,
	`openedAt` timestamp NOT NULL DEFAULT (now()),
	`firstResponseAt` timestamp,
	`lastMessageAt` timestamp NOT NULL DEFAULT (now()),
	`closedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `support_tickets_id` PRIMARY KEY(`id`),
	CONSTRAINT `support_tickets_protocol_unique` UNIQUE(`protocol`)
);
--> statement-breakpoint
ALTER TABLE `users` MODIFY COLUMN `role` enum('admin','professor','aluno','secretaria') NOT NULL DEFAULT 'aluno';--> statement-breakpoint
ALTER TABLE `audit_logs` ADD CONSTRAINT `audit_logs_actorId_users_id_fk` FOREIGN KEY (`actorId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `class_materials` ADD CONSTRAINT `class_materials_classId_school_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `school_classes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `class_materials` ADD CONSTRAINT `class_materials_subjectId_subjects_id_fk` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `class_materials` ADD CONSTRAINT `class_materials_authorId_users_id_fk` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `conversation_exports` ADD CONSTRAINT `conversation_exports_ticketId_support_tickets_id_fk` FOREIGN KEY (`ticketId`) REFERENCES `support_tickets`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `conversation_exports` ADD CONSTRAINT `conversation_exports_exportedBy_users_id_fk` FOREIGN KEY (`exportedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessment_answers` ADD CONSTRAINT `oa_answers_attempt_fk` FOREIGN KEY (`attemptId`) REFERENCES `online_assessment_attempts`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessment_answers` ADD CONSTRAINT `oa_answers_question_fk` FOREIGN KEY (`questionId`) REFERENCES `online_assessment_questions`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessment_attempts` ADD CONSTRAINT `oa_attempt_assessment_fk` FOREIGN KEY (`assessmentId`) REFERENCES `online_assessments`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessment_attempts` ADD CONSTRAINT `oa_attempt_student_fk` FOREIGN KEY (`studentId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessment_attempts` ADD CONSTRAINT `oa_attempt_class_fk` FOREIGN KEY (`classId`) REFERENCES `school_classes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessment_attempts` ADD CONSTRAINT `oa_attempt_reviewer_fk` FOREIGN KEY (`reviewedBy`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessment_questions` ADD CONSTRAINT `oa_question_assessment_fk` FOREIGN KEY (`assessmentId`) REFERENCES `online_assessments`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessments` ADD CONSTRAINT `oa_assessment_class_fk` FOREIGN KEY (`classId`) REFERENCES `school_classes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessments` ADD CONSTRAINT `oa_assessment_subject_fk` FOREIGN KEY (`subjectId`) REFERENCES `subjects`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `online_assessments` ADD CONSTRAINT `oa_assessment_author_fk` FOREIGN KEY (`authorId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_messages` ADD CONSTRAINT `support_messages_ticketId_support_tickets_id_fk` FOREIGN KEY (`ticketId`) REFERENCES `support_tickets`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_messages` ADD CONSTRAINT `support_messages_senderId_users_id_fk` FOREIGN KEY (`senderId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_ratings` ADD CONSTRAINT `support_ratings_ticketId_support_tickets_id_fk` FOREIGN KEY (`ticketId`) REFERENCES `support_tickets`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_ratings` ADD CONSTRAINT `support_ratings_studentId_users_id_fk` FOREIGN KEY (`studentId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_studentId_users_id_fk` FOREIGN KEY (`studentId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_classId_school_classes_id_fk` FOREIGN KEY (`classId`) REFERENCES `school_classes`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `support_tickets` ADD CONSTRAINT `support_tickets_assignedSecretaryId_users_id_fk` FOREIGN KEY (`assignedSecretaryId`) REFERENCES `users`(`id`) ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `audit_logs_entity_idx` ON `audit_logs` (`entityType`,`entityId`);--> statement-breakpoint
CREATE INDEX `audit_logs_actor_idx` ON `audit_logs` (`actorId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `class_materials_class_idx` ON `class_materials` (`classId`,`isPublished`);--> statement-breakpoint
CREATE INDEX `class_materials_author_idx` ON `class_materials` (`authorId`);--> statement-breakpoint
CREATE INDEX `conversation_exports_ticket_idx` ON `conversation_exports` (`ticketId`);--> statement-breakpoint
CREATE INDEX `online_attempt_student_idx` ON `online_assessment_attempts` (`studentId`,`status`);--> statement-breakpoint
CREATE INDEX `online_assessments_class_idx` ON `online_assessments` (`classId`,`isPublished`);--> statement-breakpoint
CREATE INDEX `online_assessments_author_idx` ON `online_assessments` (`authorId`);--> statement-breakpoint
CREATE INDEX `support_messages_ticket_idx` ON `support_messages` (`ticketId`,`createdAt`);--> statement-breakpoint
CREATE INDEX `support_ratings_score_idx` ON `support_ratings` (`score`);--> statement-breakpoint
CREATE INDEX `support_tickets_student_idx` ON `support_tickets` (`studentId`,`status`);--> statement-breakpoint
CREATE INDEX `support_tickets_secretary_idx` ON `support_tickets` (`assignedSecretaryId`,`status`);
