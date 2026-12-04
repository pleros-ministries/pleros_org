import { describe, expect, test } from "vitest";

import {
  SOGP_LEVELS,
  SOGP_TRACKS,
  getSogpLevel,
  validateSogpCurriculum,
} from "./curriculum";

describe("canonical SOGP curriculum", () => {
  // The Doctrinal path's levels are PPC's Levels 1 to 3 (Pastor, 2 December 2026).
  test("defines PPC Level 1 (5), Level 2 (11) and Level 3 (34)", () => {
    expect(SOGP_LEVELS.map((level) => [level.title, level.tracks.length])).toEqual([
      ["Foundations", 5], ["Doctrinal summaries", 11], ["Foundational teachings", 34],
    ]);
    expect(SOGP_TRACKS).toHaveLength(50);
    expect(SOGP_TRACKS.every((track) => track.isRequired)).toBe(true);
  });

  test("takes each level whole, in its own lesson order", () => {
    for (const level of SOGP_LEVELS) {
      expect(level.tracks.map((track) => track.sourceLevelId)).toEqual(level.tracks.map(() => level.level));
      expect(level.tracks.map((track) => track.sourceLessonNumber)).toEqual(level.tracks.map((_, index) => index + 1));
    }
    expect(getSogpLevel(3).tracks[4]).toMatchObject({ title: "Baptism of the Holy Ghost", curriculumOrder: 21, levelPosition: 5 });
    expect(SOGP_TRACKS.at(-1)).toMatchObject({ title: "Leadership in the Body of Christ", curriculumOrder: 50 });
  });

  test("validates unique positions and source coordinates", () => {
    expect(validateSogpCurriculum(SOGP_TRACKS)).toEqual([]);
    expect(
      validateSogpCurriculum([...SOGP_TRACKS, SOGP_TRACKS[0]!]),
    ).toEqual([
      "SOGP curriculum must contain exactly 50 tracks.",
      "SOGP curriculum source coordinates must be unique.",
      "SOGP curriculum positions must be unique.",
    ]);
  });
});
