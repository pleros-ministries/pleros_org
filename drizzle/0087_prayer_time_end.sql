-- Another time of prayer has a start and an end (user, 26 December 2026: "structured
-- as start time, end time"). Times saved before this keep their start only, so the
-- column allows null. An end before the start runs into the next day.
ALTER TABLE "prayer_watch_other_times" ADD COLUMN IF NOT EXISTS "prayed_until" time;
