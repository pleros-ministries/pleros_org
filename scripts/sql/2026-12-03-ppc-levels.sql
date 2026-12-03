-- Applied to production on 3 December 2026 with psql -1 (user approved). Kept as a record; do not run again.
-- PPC Levels 1 to 3 become the Doctrinal path's levels (Pastor, 2 December 2026).
-- Run inside one transaction (psql -1). Learner progress hangs off lesson ids, which are kept.

-- 1. Level 3 numbering follows the 34 recordings; the unused draft moves out of the way.
--    Numbers step aside first, since (level, number) is unique.
UPDATE lessons SET lesson_number = lesson_number + 1000 WHERE id BETWEEN 63 AND 72;
UPDATE lessons SET lesson_number = CASE id WHEN 63 THEN 5 WHEN 64 THEN 25 WHEN 65 THEN 8 WHEN 66 THEN 9 WHEN 67 THEN 17 WHEN 68 THEN 18 WHEN 69 THEN 22 WHEN 70 THEN 23 WHEN 71 THEN 19 WHEN 72 THEN 100 END, updated_at = now() WHERE id BETWEEN 63 AND 72;

-- 2. The 25 Level 3 teachings that had no lesson yet (no quiz or written prompt yet).
INSERT INTO lessons (level_id, lesson_number, title, audio_url, status) VALUES
  (3, 1, 'Knowing God in Truth', 'https://media.pleros.org/level-3/01-knowing-god-in-truth.mp3', 'published'),
  (3, 2, 'The Process of Bible Interpretation', 'https://media.pleros.org/level-3/02-the-process-of-bible-interpretation.mp3', 'published'),
  (3, 3, 'Reality of Redemption', 'https://media.pleros.org/level-3/03-reality-of-redemption.mp3', 'published'),
  (3, 4, 'Roadmap of Purpose', 'https://media.pleros.org/level-3/04-roadmap-of-purpose.mp3', 'published'),
  (3, 6, 'Discipleship – The Path for Growth', 'https://media.pleros.org/level-3/06-discipleship-the-path-for-growth.mp3', 'published'),
  (3, 7, 'Your Place in the Local Church', 'https://media.pleros.org/level-3/07-your-place-in-the-local-church.mp3', 'published'),
  (3, 10, 'True Worship', 'https://media.pleros.org/level-3/10-true-worship.mp3', 'published'),
  (3, 11, 'The Newness of Life', 'https://media.pleros.org/level-3/11-the-newness-of-life.mp3', 'published'),
  (3, 12, 'The Forgiveness of Sins', 'https://media.pleros.org/level-3/12-the-forgiveness-of-sins.mp3', 'published'),
  (3, 13, 'The Truth on Morality', 'https://media.pleros.org/level-3/13-the-truth-on-morality.mp3', 'published'),
  (3, 14, 'The Righteousness of God in Christ', 'https://media.pleros.org/level-3/14-the-righteousness-of-god-in-christ.mp3', 'published'),
  (3, 15, 'The Love Nature', 'https://media.pleros.org/level-3/15-the-love-nature.mp3', 'published'),
  (3, 16, 'Spiritual Warfare', 'https://media.pleros.org/level-3/16-spiritual-warfare.mp3', 'published'),
  (3, 20, 'Leading in the Newness of Life', 'https://media.pleros.org/level-3/20-leading-in-the-newness-of-life.mp3', 'published'),
  (3, 21, 'Relationship in the Newness of Life', 'https://media.pleros.org/level-3/21-relationship-in-the-newness-of-life.mp3', 'published'),
  (3, 24, 'The Hidden Man', 'https://media.pleros.org/level-3/24-the-hidden-man.mp3', 'published'),
  (3, 26, 'Faith for Natural Life', 'https://media.pleros.org/level-3/26-faith-for-natural-life.mp3', 'published'),
  (3, 27, 'Biblical Financial Stewardship', 'https://media.pleros.org/level-3/27-biblical-financial-stewardship.mp3', 'published'),
  (3, 28, 'Angels – Ministers in God’s Purpose', 'https://media.pleros.org/level-3/28-angels-ministers-in-gods-purpose.mp3', 'published'),
  (3, 29, 'The Law – The Content and Its Systems', 'https://media.pleros.org/level-3/29-the-law-the-content-and-its-systems.mp3', 'published'),
  (3, 30, 'Concerning the Last Days', 'https://media.pleros.org/level-3/30-concerning-the-last-days.mp3', 'published'),
  (3, 31, 'Understanding the Book of Revelation', 'https://media.pleros.org/level-3/31-understanding-the-book-of-revelation.mp3', 'published'),
  (3, 32, 'Civic Responsibility in God’s Purpose', 'https://media.pleros.org/level-3/32-civic-responsibility-in-gods-purpose.mp3', 'published'),
  (3, 33, 'The Decision of a Local Church', 'https://media.pleros.org/level-3/33-the-decision-of-a-local-church.mp3', 'published'),
  (3, 34, 'Leadership in the Body of Christ', 'https://media.pleros.org/level-3/34-leadership-in-the-body-of-christ.mp3', 'published');

-- 3. Every PPC lesson plays its edited recording from media.pleros.org.
UPDATE lessons AS l SET audio_url = v.url, updated_at = now() FROM (VALUES
  (47, 'https://media.pleros.org/level-1/01-gospel-the-word-of-truth.mp3'),
  (48, 'https://media.pleros.org/level-1/02-gods-purpose-why-we-exist.mp3'),
  (49, 'https://media.pleros.org/level-1/03-the-new-creation-who-you-are-in-christ.mp3'),
  (50, 'https://media.pleros.org/level-1/04-faith-stand-how-to-grow-in-christ.mp3'),
  (51, 'https://media.pleros.org/level-1/05-commitment-how-to-fulfil-purpose.mp3'),
  (52, 'https://media.pleros.org/level-2/01-introduction-to-doctrinal-summaries.mp3'),
  (53, 'https://media.pleros.org/level-2/02-bibliology.mp3'),
  (54, 'https://media.pleros.org/level-2/03-god-and-his-eternal-purpose.mp3'),
  (55, 'https://media.pleros.org/level-2/04-biblical-origin-and-ontology.mp3'),
  (56, 'https://media.pleros.org/level-2/05-sin-and-its-implication.mp3'),
  (57, 'https://media.pleros.org/level-2/06-gods-wisdom-towards-redemption.mp3'),
  (58, 'https://media.pleros.org/level-2/07-christology.mp3'),
  (59, 'https://media.pleros.org/level-2/08-redemption.mp3'),
  (60, 'https://media.pleros.org/level-2/09-church-and-its-mission.mp3'),
  (61, 'https://media.pleros.org/level-2/10-eschatology.mp3'),
  (62, 'https://media.pleros.org/level-2/11-the-new-creation.mp3'),
  (63, 'https://media.pleros.org/level-3/05-baptism-of-the-holy-ghost.mp3'),
  (64, 'https://media.pleros.org/level-3/25-discipline-the-drive-of-the-spirit.mp3'),
  (65, 'https://media.pleros.org/level-3/08-the-walk-of-faith.mp3'),
  (66, 'https://media.pleros.org/level-3/09-the-life-of-prayer.mp3'),
  (67, 'https://media.pleros.org/level-3/17-believers-authority.mp3'),
  (68, 'https://media.pleros.org/level-3/18-healing-in-the-newness-of-life.mp3'),
  (69, 'https://media.pleros.org/level-3/22-natural-assignment-in-the-newness-of-life.mp3'),
  (70, 'https://media.pleros.org/level-3/23-spiritual-assignment-in-the-newness-of-life.mp3'),
  (71, 'https://media.pleros.org/level-3/19-supernatural-in-the-newness-of-life.mp3')
) AS v(id, url) WHERE l.id = v.id;

-- 4. Both cohorts' tracks become the 50 PPC teachings in order: Level 1, 2, then 3, a day each.
DELETE FROM sogp_cohort_tracks WHERE cohort_id IN (1, 2);
INSERT INTO sogp_cohort_tracks (cohort_id, lesson_id, day_number, week_number, release_at, curriculum_level, curriculum_order, is_required)
SELECT c.id, o.lesson_id, o.ord, ceil(o.ord / 7.0)::int, ((c.starts_at AT TIME ZONE 'UTC')::date + o.ord + time '05:00') AT TIME ZONE 'UTC', o.level_id, o.ord, true
FROM sogp_cohorts c
CROSS JOIN (
  SELECT id AS lesson_id, level_id, row_number() OVER (ORDER BY level_id, lesson_number)::int AS ord
  FROM lessons WHERE level_id IN (1, 2, 3) AND status = 'published'
) o
WHERE c.id IN (1, 2);
