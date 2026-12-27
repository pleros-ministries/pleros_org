-- The headings on lesson 51's notes, written work and marking guide follow its new name,
-- Discipline (user, 27 December 2026). Only the headings: the transcript stays as spoken.
UPDATE lessons
SET notes_content = regexp_replace(notes_content,
      '^<h2>Commitment - How to Fulfill Purpose</h2>(\s*)<p>Commitment - How to Fulfill Purpose',
      '<h2>Discipline - How to Fulfill Purpose</h2>\1<p>Discipline - How to Fulfill Purpose'),
    response_prompt = regexp_replace(response_prompt, '^<h2>Commitment –', '<h2>Discipline –'),
    response_marking_guide = regexp_replace(response_marking_guide, '^<h2>Commitment –', '<h2>Discipline –'),
    updated_at = now()
WHERE id = 51 AND title = 'Discipline: How to Fulfil Purpose';
