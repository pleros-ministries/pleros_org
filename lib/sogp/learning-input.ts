import { CommunityError } from "@/lib/community/errors";
// The Personalised path ("doctrinal") was removed (user, 4 December 2026). Rows still holding it read
// as no path chosen, so those learners choose again; their listens are kept.
export type SogpLearningPath = "traditional" | "podcast_one" | "podcast_two" | "video";

/** Library teachings in the plan, listen and playback tables use "teaching:<id>" keys (migration 0079). */
export const TEACHING_KEY_PREFIX = "teaching:";
export const isTeachingKey = (guid: string) => guid.startsWith(TEACHING_KEY_PREFIX);
export const teachingKey = (id: number) => `${TEACHING_KEY_PREFIX}${id}`;
/** SOGP lessons in a plan (the Doctrinal path's own picks) use "lesson:<id>" keys. */
export const LESSON_KEY_PREFIX = "lesson:";
export const isLessonKey = (guid: string) => guid.startsWith(LESSON_KEY_PREFIX);
export const lessonKey = (id: number) => `${LESSON_KEY_PREFIX}${id}`;
/** Videos on the Video series path use "video:<series>:<id>" keys (migration 0090). */
export const VIDEO_KEY_PREFIX = "video:";
export const isVideoKey = (guid: string) => guid.startsWith(VIDEO_KEY_PREFIX);
export const videoKey = (series: string, id: string) => `${VIDEO_KEY_PREFIX}${series}:${id}`;
/** A podcast episode, as opposed to a Library teaching, an SOGP lesson or a video. */
export const isPodcastGuid = (guid: string) => !isTeachingKey(guid) && !isLessonKey(guid) && !isVideoKey(guid);
export const isPodcastPath = (path: SogpLearningPath | null | undefined): path is "podcast_one" | "podcast_two" => path === "podcast_one" || path === "podcast_two";
/** Paths that follow a saved plan of items rather than the cohort's tracks: the podcast and Video series. */
export const isPlanPath = (path: SogpLearningPath | null | undefined): path is "podcast_one" | "podcast_two" | "video" => isPodcastPath(path) || path === "video";
/** Episodes per day on each podcast path. */
export const planPace = (path: "podcast_one" | "podcast_two"): 1 | 2 => path === "podcast_two" ? 2 : 1;

export function learningRequest(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new CommunityError("Check your learning settings.");
  return value as Record<string, unknown>;
}
export function learningRevision(value: unknown) {
  if (typeof value !== "number" || !Number.isInteger(value) || value < 0 || value >= 2147483647) throw new CommunityError("Reload your learning plan before saving.");
  return value;
}
/** Video series is saved by its own choice of series, never by naming the path. */
export function learningPath(value: unknown): Exclude<SogpLearningPath, "video"> {
  if (value !== "traditional" && value !== "podcast_one" && value !== "podcast_two") throw new CommunityError("Choose the doctrinal path or a podcast pace.");
  return value;
}
export function learningGuid(value: unknown) {
  if (typeof value !== "string" || !value || value.trim() !== value) throw new CommunityError("Choose a valid episode.");
  return value;
}
export function learningPosition(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0) throw new CommunityError("Choose a valid playback position.");
  return value;
}
