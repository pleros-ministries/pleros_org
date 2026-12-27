-- Hear a finished podcast series again (user, 27 December 2026). The first listen in
-- podcast_episode_progress stays the record of what someone has finished; hearing it again is
-- kept apart. Additive only: nothing already saved changes.

-- When an episode in someone's plan was queued to hear again; empty for a first listen.
ALTER TABLE "sogp_learning_plan_items" ADD COLUMN IF NOT EXISTS "again_since" timestamp with time zone;

-- Each time an episode was heard again.
CREATE TABLE IF NOT EXISTS "sogp_episode_relistens" (
  "id" serial PRIMARY KEY,
  "user_id" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
  "episode_guid" text NOT NULL,
  "heard_at" timestamp with time zone NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS "sogp_episode_relistens_user_heard_idx" ON "sogp_episode_relistens" ("user_id", "heard_at");
CREATE INDEX IF NOT EXISTS "sogp_episode_relistens_heard_idx" ON "sogp_episode_relistens" ("heard_at");

-- Every listen, first or again, for "what was heard on this day".
CREATE OR REPLACE VIEW "podcast_listens" AS
  SELECT "user_id", "episode_guid", "listened_at" FROM "podcast_episode_progress"
  UNION ALL
  SELECT "user_id", "episode_guid", "heard_at" FROM "sogp_episode_relistens";
