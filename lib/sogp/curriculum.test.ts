import { describe, expect, test } from "vitest";

import {
  SOGP_LEVELS,
  SOGP_TRACKS,
  getSogpLevel,
  validateSogpCurriculum,
} from "./curriculum";

describe("canonical SOGP curriculum", () => {
  // Levels are separate Doctrinal paths (user, 2 December 2026): Level 2 holds twelve, Level 4 waits.
  test("defines Level 1 (6), Level 2 (12), Level 3 (6) and an empty Level 4", () => {
    expect(SOGP_LEVELS.map((level) => level.tracks.length)).toEqual([
      6, 12, 6, 0,
    ]);
    expect(SOGP_TRACKS).toHaveLength(24);
    expect(SOGP_TRACKS.every((track) => track.isRequired)).toBe(true);
    expect(
      new Set(
        SOGP_TRACKS.map(
          (track) => `${track.sourceLevelId}.${track.sourceLessonNumber}`,
        ),
      ).size,
    ).toBe(24);
  });

  test("ends Level 1 with Baptism and Level 2 with The Walk of Faith", () => {
    expect(SOGP_TRACKS[5]).toMatchObject({
      curriculumLevel: 1,
      curriculumOrder: 6,
      levelPosition: 6,
      sourceLevelId: 3,
      sourceLessonNumber: 1,
      title: "Baptism of the Holy Ghost",
    });
    expect(SOGP_TRACKS[17]).toMatchObject({
      curriculumLevel: 2,
      curriculumOrder: 18,
      levelPosition: 12,
      sourceLevelId: 3,
      sourceLessonNumber: 3,
      title: "The Walk of Faith",
    });
  });

  test("keeps PPC Level 2 whole in Level 2, then The Walk of Faith", () => {
    expect(
      getSogpLevel(2).tracks.map(
        (track) => `${track.sourceLevelId}.${track.sourceLessonNumber}`,
      ),
    ).toEqual(["2.1", "2.2", "2.3", "2.4", "2.5", "2.6", "2.7", "2.8", "2.9", "2.10", "2.11", "3.3"]);
    expect(getSogpLevel(3).tracks[0]).toMatchObject({ title: "The Life of Prayer", curriculumOrder: 19, levelPosition: 1 });
  });

  test("validates unique positions and source coordinates", () => {
    expect(validateSogpCurriculum(SOGP_TRACKS)).toEqual([]);
    expect(
      validateSogpCurriculum([...SOGP_TRACKS, SOGP_TRACKS[0]!]),
    ).toEqual([
      "SOGP curriculum must contain exactly 24 tracks.",
      "SOGP curriculum source coordinates must be unique.",
      "SOGP curriculum positions must be unique.",
    ]);
  });
});
