-- Video series as a third SOGP path (user, 27 December 2026): "video", one or two videos a day.
-- Only the allowed values widen. No row, column or table changes: the videos chosen and watched
-- are kept in the plan and listening tables already there, under "video:<series>:<id>" keys.
ALTER TABLE "sogp_learning_preferences" DROP CONSTRAINT "sogp_learning_preferences_path_check";
--> statement-breakpoint
ALTER TABLE "sogp_learning_preferences" ADD CONSTRAINT "sogp_learning_preferences_path_check" CHECK ("sogp_learning_preferences"."path" in ('traditional','podcast_one','podcast_two','doctrinal','video'));
--> statement-breakpoint
ALTER TABLE "sogp_learning_preferences" DROP CONSTRAINT "sogp_learning_preferences_pace_check";
--> statement-breakpoint
ALTER TABLE "sogp_learning_preferences" ADD CONSTRAINT "sogp_learning_preferences_pace_check" CHECK ("sogp_learning_preferences"."episodes_per_day" in (1,2) and ("sogp_learning_preferences"."path" in ('traditional','video') or ("sogp_learning_preferences"."path" in ('podcast_one','doctrinal') and "sogp_learning_preferences"."episodes_per_day" = 1) or ("sogp_learning_preferences"."path" = 'podcast_two' and "sogp_learning_preferences"."episodes_per_day" = 2)));
--> statement-breakpoint
-- The guided tour remembers which path someone is being shown.
ALTER TABLE "learning_tour_progress" DROP CONSTRAINT "learning_tour_progress_path_check";
--> statement-breakpoint
ALTER TABLE "learning_tour_progress" ADD CONSTRAINT "learning_tour_progress_path_check" CHECK ("learning_tour_progress"."path" is null or "learning_tour_progress"."path" in ('sogp','podcast','doctrinal','video'));
