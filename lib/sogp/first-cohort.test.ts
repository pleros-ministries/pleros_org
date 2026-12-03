import { describe, expect, test } from "vitest";

import { buildFirstCohortTrackSelection } from "./first-cohort";

describe("buildFirstCohortTrackSelection", () => {
  test("builds PPC's 50 required tracks across three levels, a day each", () => {
    const tracks = buildFirstCohortTrackSelection();

    expect(tracks).toHaveLength(50);
    expect(tracks.map((track) => track.dayNumber)).toEqual(Array.from({ length: 50 }, (_, index) => index + 1));
    expect(tracks.every((track) => track.isRequired)).toBe(true);
    expect(tracks.filter((track) => track.curriculumLevel === 1)).toHaveLength(5);
    expect(tracks.filter((track) => track.curriculumLevel === 2)).toHaveLength(11);
    expect(tracks.filter((track) => track.curriculumLevel === 3)).toHaveLength(34);
    expect(tracks[16]).toMatchObject({ levelId: 3, lessonNumber: 1, curriculumLevel: 3, dayNumber: 17, weekNumber: 3 });
    expect(tracks.at(-1)).toMatchObject({ levelId: 3, lessonNumber: 34, dayNumber: 50, weekNumber: 8 });
  });
});
