import { SOGP_LEVELS, type SogpCurriculumLevel } from "@/lib/sogp/curriculum";
import type { SogpDashboardTrack } from "@/lib/sogp/types";

/**
 * A PPC teaching in the Library. Any teaching of the person's course can be ticked heard (`lessonId`;
 * user, 12 December 2026); `open` says whether its lesson page can be opened yet.
 */
export type LibraryTeaching = { key: string; title: string; heard: boolean; dayNumber: number | null; open: boolean; lessonId: number | null };
export type LibraryLevel = { level: SogpCurriculumLevel; title: string; teachings: LibraryTeaching[]; heard: number; total: number };

/**
 * The perfecting course in the Library (Pastor, 11 December 2026): PPC Levels 1 to 3, each teaching
 * in its order, heard whether it was heard on the SOGP path or ticked by the person. Without a course
 * (not enrolled) the levels still show their teachings, none of them open.
 */
export function libraryLevels(tracks: SogpDashboardTrack[] | null): LibraryLevel[] {
  return SOGP_LEVELS.map(definition => {
    const published = (tracks ?? []).filter(track => track.curriculumLevel === definition.level && track.lesson.status === "published")
      .sort((a, b) => a.curriculumOrder - b.curriculumOrder);
    const teachings: LibraryTeaching[] = published.length
      ? published.map(track => ({ key: `track-${track.id}`, title: track.lesson.title, heard: track.progress.audioListened,
        dayNumber: track.dayNumber, open: track.accessible && track.dayNumber != null, lessonId: track.lesson.id }))
      : definition.tracks.map(track => ({ key: `source-${track.sourceLevelId}-${track.sourceLessonNumber}`, title: track.title, heard: false, dayNumber: null, open: false, lessonId: null }));
    return { level: definition.level, title: definition.title, teachings, heard: teachings.filter(item => item.heard).length, total: teachings.length };
  });
}

/** The line under a level: "All listened", "4 of 11 listened" or "11 teachings". */
export function levelLine({ heard, total }: Pick<LibraryLevel, "heard" | "total">) {
  if (total && heard === total) return "All listened";
  return heard ? `${heard} of ${total} listened` : `${total} teachings`;
}

/** The course across PPC 1 to 3: how many teachings were heard of how many. */
export function courseTotals(levels: Pick<LibraryLevel, "heard" | "total">[]) {
  return levels.reduce((sum, level) => ({ heard: sum.heard + level.heard, total: sum.total + level.total }), { heard: 0, total: 0 });
}

/**
 * Advanced PPC is PPC 5 (Pastor, 11 December 2026): the published lessons of level 5, which admins add at
 * /admin/content. It opens as soon as one is published; until then its card and page say Coming soon.
 */
export const ADVANCED_PPC_LEVEL = 5;

/** An Advanced PPC teaching in the Library, in its order; `heard` is the person's own listen. */
export type AdvancedTeaching = { lessonId: number; title: string; heard: boolean };

/** Where a teaching sits among the others, and the teachings either side of it. Null when it isn't one. */
export function advancedPlace<T extends { lessonId: number }>(teachings: T[], lessonId: number) {
  const index = teachings.findIndex(item => item.lessonId === lessonId);
  if (index < 0) return null;
  return { position: index + 1, total: teachings.length, previous: teachings[index - 1] ?? null, next: teachings[index + 1] ?? null };
}

/**
 * The podcast card's count (Pastor, 12 December 2026): the feed's episodes, each counted once, and how many
 * of them the person has listened to. Episodes that left the feed don't count.
 */
export function podcastProgress(episodeGuids: string[], listened: string[]) {
  const feed = new Set(episodeGuids.map(guid => guid.trim()).filter(Boolean));
  const heard = new Set(listened.map(guid => guid.trim()).filter(guid => feed.has(guid)));
  return { heard: heard.size, total: feed.size };
}

/**
 * The still that stands for the discipleship foundations in Library (user, 14 December 2026: a more decent
 * still): the Local Church video at 0:02, a calm closed-mouth smile (the 5:36 close looked odd, user, 14 December 2026); every Drive thumbnail caught the
 * speaker mid-word, and the Healing frame used first read oddly (user, 14 December 2026).
 */
export const FOUNDATIONS_STILL = "/assets/dashboard/library/discipleship-foundations-calm.webp";

/**
 * The Video series page's own stills (user, 14 December 2026: the faces there read oddly). The wide foundations
 * card takes the close of the Baptism of the Holy Ghost video (a relaxed, real smile, eyes on the camera; user,
 * 14 December 2026, after a Nano Banana smile looked nothing like him), since the smile above reads as a smirk when
 * it's that large. Never an AI-changed face for this card. Most Important Questions takes the Salvation video at 1:01 (open hands over the open book,
 * user, 14 December 2026), retouched with Nano Banana in AI Studio to settle his mouth into a warm smile and brighten
 * the tone, then lifted a little more here; every frame of those videos catches him mid-word.
 */
export const FOUNDATIONS_WIDE_STILL = "/assets/dashboard/library/discipleship-foundations-baptism.webp";
export const SERIES_STILLS: Record<string, string> = {
  "most-important-questions": "/assets/dashboard/library/most-important-questions-open.webp",
};

/** Every video behind Library's Video series card: the discipleship foundations and each series' videos. */
export function libraryVideoCount(foundations: number, series: { videoCount: number }[]) {
  return series.reduce((sum, item) => sum + item.videoCount, foundations);
}
