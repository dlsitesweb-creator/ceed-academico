ALTER TABLE `teaching_assignments` DROP INDEX `teaching_assignment_class_subject_unique`;--> statement-breakpoint
ALTER TABLE `teaching_assignments` DROP INDEX `teaching_assignment_unique`;--> statement-breakpoint
ALTER TABLE `teaching_assignments` DROP FOREIGN KEY `teaching_assignments_classId_school_classes_id_fk`;
--> statement-breakpoint
ALTER TABLE `teaching_assignments` ADD CONSTRAINT `teaching_assignment_subject_unique` UNIQUE(`subjectId`);--> statement-breakpoint
ALTER TABLE `teaching_assignments` ADD CONSTRAINT `teaching_assignment_unique` UNIQUE(`teacherId`,`subjectId`);--> statement-breakpoint
ALTER TABLE `teaching_assignments` DROP COLUMN `classId`;