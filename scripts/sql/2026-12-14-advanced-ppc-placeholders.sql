-- Applied to production on 14 December 2026 in one transaction (user approved). Kept as a record; do not run again.
-- Advanced PPC (PPC 5) opens in Library as soon as level 5 has a published lesson (user, 14 December 2026).
-- Level 5's ten rows are placeholders seeded on 13 March 2026 ("Advanced study 1" to "10", audio on
-- example.com), and all ten are published, so they would show in Library as real teachings.
-- Nothing refers to them (checked 14 December 2026: no student_progress, quiz_questions, quiz_attempts,
-- sogp_cohort_tracks, qa_threads, written_submissions or next_learning rows).
-- Deleting them also frees lesson numbers 1 to 10 for the real teachings, added at Admin → Content.
-- Run inside one transaction (psql -1). It refuses to delete anything unless it finds exactly those ten.

DO $$
DECLARE deleted integer;
BEGIN
  DELETE FROM lessons
  WHERE level_id = 5
    AND id BETWEEN 83 AND 92
    AND audio_url LIKE 'https://example.com/audio/level-5/%'
    AND audio_upload_key IS NULL;
  GET DIAGNOSTICS deleted = ROW_COUNT;
  IF deleted <> 10 THEN
    RAISE EXCEPTION 'Expected to delete the 10 level 5 placeholders, found %', deleted;
  END IF;
END $$;
