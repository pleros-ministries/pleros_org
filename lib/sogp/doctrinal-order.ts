import { isLessonKey, LESSON_KEY_PREFIX } from "./learning-input";

type OrderState = { path: string; plan: { episodeGuids: readonly string[]; historyEpisodeGuids: readonly string[] } | null } | null | undefined;

/**
 * The Doctrinal path's own picks, in order (Choose your path, 3 December 2026): the lesson ids
 * of a plan saved on the Doctrinal path, or null on the suggested order.
 */
export function doctrinalPicks(state: OrderState): number[] | null {
  if (state?.path !== "traditional" || !state.plan) return null;
  const guids = [...state.plan.historyEpisodeGuids, ...state.plan.episodeGuids];
  if (!guids.length || !guids.every(isLessonKey)) return null;
  return guids.map(guid => Number(guid.slice(LESSON_KEY_PREFIX.length)));
}

/**
 * The Doctrinal path's tracks in the order they're taken: the learner's picks when they chose
 * their own, otherwise every level in turn, Level 1, 2 then 3 (Pastor, 2 December 2026).
 */
export function doctrinalOrder<T extends { lesson: { id: number }; dayNumber: number | null }>(tracks: readonly T[], state: OrderState): T[] {
  const picks = doctrinalPicks(state);
  if (!picks) return [...tracks].filter(track => track.dayNumber != null).sort((a, b) => a.dayNumber! - b.dayNumber!);
  const byLesson = new Map(tracks.map(track => [track.lesson.id, track]));
  return picks.flatMap(id => byLesson.get(id) ?? []);
}
