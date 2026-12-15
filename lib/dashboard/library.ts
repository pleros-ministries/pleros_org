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
  return heard ? `${heard} of ${total} listened` : teachingCount(total);
}

/** "1 teaching", "11 teachings". */
export function teachingCount(total: number) {
  return `${total} ${total === 1 ? "teaching" : "teachings"}`;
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
export type AdvancedTeaching = { lessonId: number; lessonNumber: number; title: string; heard: boolean };

/**
 * Advanced PPC's courses (14 December 2026): the recordings come as the Pastor's CDO courses. A teaching's
 * course is its number's hundreds (lesson 914 is CDO 9's 14th recording), so a missing part slots in at its
 * number. `prefix` is how the course's name opens each title; the course's own list leaves it off.
 */
export const ADVANCED_COURSES: Record<number, { title: string; prefix: string }> = {
  2: { title: "God", prefix: "God – " },
  4: { title: "Sin and its implication", prefix: "Sin and Its Implication – " },
  5: { title: "God’s wisdom toward redemption", prefix: "God’s Wisdom toward Redemption – " },
  9: { title: "Eschatology", prefix: "Eschatology – " },
};

type AdvancedItem = { lessonId: number; lessonNumber: number; title: string; heard: boolean };

/** One CDO course and its teachings, in order. `cdo` is 0 for teachings numbered outside the courses. */
export type AdvancedCourse<T extends AdvancedItem> = { cdo: number; title: string; heard: number; total: number; teachings: (T & { shortTitle: string })[] };

/** Advanced PPC's teachings as courses, in course order; any teaching numbered outside a known course comes last. */
export function advancedCourses<T extends AdvancedItem>(teachings: T[]): AdvancedCourse<T>[] {
  const byCdo = new Map<number, AdvancedCourse<T>>();
  for (const item of teachings) {
    const known = ADVANCED_COURSES[Math.floor(item.lessonNumber / 100)];
    const cdo = known ? Math.floor(item.lessonNumber / 100) : 0;
    const course = byCdo.get(cdo) ?? { cdo, title: known?.title ?? "More teachings", heard: 0, total: 0, teachings: [] };
    byCdo.set(cdo, course);
    const shortTitle = known && item.title.startsWith(known.prefix) ? item.title.slice(known.prefix.length) : item.title;
    course.teachings.push({ ...item, shortTitle });
    course.total += 1;
    if (item.heard) course.heard += 1;
  }
  return [...byCdo.values()].sort((a, b) => (a.cdo || 100) - (b.cdo || 100));
}

/**
 * Where a teaching sits: its course, its place in that course, and the teachings either side of it across the
 * whole of Advanced PPC (Continue carries on into the next course). Null when it isn't one.
 */
export function advancedPlace<T extends AdvancedItem>(teachings: T[], lessonId: number) {
  const courses = advancedCourses(teachings);
  const flat = courses.flatMap(course => course.teachings.map(item => ({ item, course })));
  const index = flat.findIndex(({ item }) => item.lessonId === lessonId);
  if (index < 0) return null;
  const { item, course } = flat[index]!;
  const side = (entry: (typeof flat)[number] | undefined) => entry ? { lessonId: entry.item.lessonId, title: entry.item.title, course: entry.course.title, cdo: entry.course.cdo } : null;
  return {
    shortTitle: item.shortTitle,
    course: course.title,
    position: course.teachings.findIndex(other => other.lessonId === lessonId) + 1,
    total: course.total,
    previous: side(flat[index - 1]),
    next: side(flat[index + 1]),
  };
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
