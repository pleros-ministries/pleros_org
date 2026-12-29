-- Report seen and the weekly report card (Pastor, 29 December 2026). Only adds: two tables and one
-- notification kind. No existing row changes.
-- Who has seen a day's submitted report, once each: the person it belongs to is told.
CREATE TABLE IF NOT EXISTS "daily_report_seen" (
  "user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "report_date" date NOT NULL,
  "seen_by_user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "seen_at" timestamp with time zone DEFAULT now() NOT NULL,
  PRIMARY KEY ("user_id", "report_date", "seen_by_user_id"),
  CONSTRAINT "daily_report_seen_not_self_check" CHECK ("user_id" <> "seen_by_user_id")
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "daily_report_seen_by_idx" ON "daily_report_seen" ("seen_by_user_id", "report_date");
--> statement-breakpoint
-- Last week's report card on You Home: a row once its pop-up is closed, opened_at once it's been read.
CREATE TABLE IF NOT EXISTS "report_card_views" (
  "user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "week_start" date NOT NULL,
  "shown_at" timestamp with time zone DEFAULT now() NOT NULL,
  "opened_at" timestamp with time zone,
  PRIMARY KEY ("user_id", "week_start")
);
--> statement-breakpoint
ALTER TYPE "public"."community_notification_kind" ADD VALUE IF NOT EXISTS 'daily_report_seen';
