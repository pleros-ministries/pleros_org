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
