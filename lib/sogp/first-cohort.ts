import { SOGP_TRACKS, type SogpCurriculumLevel } from "./curriculum";

export type SogpTrackSelection = {
  levelId: 1 | 2 | 3;
  lessonNumber: number;
  dayNumber: number;
  weekNumber: number;
  curriculumLevel: SogpCurriculumLevel;
  curriculumOrder: number;
  isRequired: true;
  liveSessionNumber: null;
};

export function buildFirstCohortTrackSelection(): SogpTrackSelection[] {
  return SOGP_TRACKS.map((track) => ({
    levelId: track.sourceLevelId,
    lessonNumber: track.sourceLessonNumber,
    dayNumber: track.curriculumOrder,
    // Seven teachings a week, in the order taken (PPC levels, 3 December 2026).
    weekNumber: Math.ceil(track.curriculumOrder / 7),
    curriculumLevel: track.curriculumLevel,
    curriculumOrder: track.curriculumOrder,
    isRequired: true,
    liveSessionNumber: null,
  }));
}
