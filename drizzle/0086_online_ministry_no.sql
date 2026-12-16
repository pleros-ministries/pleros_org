-- Online ministry answered Yes or No (user, 16 December 2026), as evangelism,
-- discipleship and meetings are: a No keeps its reason in daily_report_no_reasons.
-- An online No sets no "nil" declaration; Online ministry never changes the Ministry status.
ALTER TABLE "daily_report_no_reasons" DROP CONSTRAINT "daily_report_no_reasons_part_check";
--> statement-breakpoint
ALTER TABLE "daily_report_no_reasons" ADD CONSTRAINT "daily_report_no_reasons_part_check" CHECK ("part" in ('evangelism', 'discipleship', 'meetings', 'online'));
