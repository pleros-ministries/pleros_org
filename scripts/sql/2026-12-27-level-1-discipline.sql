-- Level 1's fifth teaching is now called Discipline, not Commitment (user, 27 December 2026).
-- The recording is the same audio, retitled; lesson 51 keeps its id, so progress carries over.
UPDATE lessons
SET title = 'Discipline: How to Fulfil Purpose',
    audio_url = 'https://media.pleros.org/level-1/05-discipline-how-to-fulfil-purpose.mp3',
    updated_at = now()
WHERE id = 51
  AND level_id = 1
  AND lesson_number = 5
  AND audio_url = 'https://media.pleros.org/level-1/05-commitment-how-to-fulfil-purpose.mp3';
