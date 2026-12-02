-- Levels as separate Doctrinal paths (user, 2 December 2026): the level a
-- learner chose. Empty means Level 1, so nobody's progress changes.
ALTER TABLE "sogp_learning_preferences" ADD COLUMN "doctrinal_level" integer;
--> statement-breakpoint
ALTER TABLE "sogp_learning_preferences" ADD CONSTRAINT "sogp_learning_preferences_doctrinal_level_check" CHECK ("doctrinal_level" IS NULL OR "doctrinal_level" BETWEEN 1 AND 4);
