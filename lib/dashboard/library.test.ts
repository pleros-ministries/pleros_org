import { describe, expect, it } from "vitest";

import { advancedPlace, courseTotals, levelLine, libraryLevels, libraryVideoCount, podcastProgress } from "./library";
import type { SogpDashboardTrack } from "@/lib/sogp/types";

const track = (id: number, level: number, order: number, title: string, extra: { heard?: boolean; open?: boolean; status?: "draft" | "published"; day?: number | null } = {}) => ({
  id, dayNumber: extra.day === undefined ? id : extra.day, weekNumber: 1, curriculumLevel: level, curriculumOrder: order, isRequired: true, liveSessionNumber: null, releaseAt: new Date(0),
  lesson: { id, levelId: level, lessonNumber: order, title, audioUrl: null, notesContent: null, responsePrompt: null, status: extra.status ?? "published" },
  progress: { audioListened: Boolean(extra.heard), notesRead: false, quizPassed: false, writtenApproved: false },
  completed: false, accessible: extra.open ?? true,
}) as SogpDashboardTrack;

describe("libraryLevels", () => {
  it("shows the three PPC levels from the curriculum when there's no course", () => {
    const levels = libraryLevels(null);
    expect(levels.map(level => [level.level, level.title, level.total])).toEqual([[1, "Foundations", 5], [2, "Doctrinal summaries", 11], [3, "Foundational teachings", 34]]);
    expect(levels.flatMap(level => level.teachings).every(item => !item.open && !item.heard && item.lessonId === null)).toBe(true);
  });

  it("orders a level's published teachings and counts what was heard", () => {
    const levels = libraryLevels([
      track(2, 1, 2, "Second", { heard: true }),
      track(1, 1, 1, "First"),
      track(3, 1, 3, "Draft", { status: "draft" }),
      track(4, 1, 4, "Locked", { open: false }),
    ]);
    expect(levels[0]!.teachings.map(item => [item.title, item.heard, item.open])).toEqual([["First", false, true], ["Second", true, true], ["Locked", false, false]]);
    expect(levels[0]!.heard).toBe(1);
    // Every teaching of the course can be ticked, open yet or not (user, 12 December 2026).
    expect(levels[0]!.teachings.map(item => item.lessonId)).toEqual([1, 2, 4]);
    expect(levels[0]!.total).toBe(3);
  });

  it("keeps a teaching with no day closed", () => {
    expect(libraryLevels([track(1, 2, 1, "No day", { day: null })])[1]!.teachings[0]!.open).toBe(false);
  });
});

describe("levelLine", () => {
  it("says how far a level has got", () => {
    expect(levelLine({ heard: 0, total: 11 })).toBe("11 teachings");
    expect(levelLine({ heard: 4, total: 11 })).toBe("4 of 11 listened");
    expect(levelLine({ heard: 5, total: 5 })).toBe("All listened");
  });
});

describe("courseTotals", () => {
  it("adds the levels up", () => {
    expect(courseTotals([{ heard: 5, total: 5 }, { heard: 4, total: 11 }, { heard: 0, total: 34 }])).toEqual({ heard: 9, total: 50 });
  });
});

describe("podcastProgress", () => {
  it("counts each feed episode once and ignores episodes that left the feed", () => {
    expect(podcastProgress(["a", "b", "b", "c", " "], ["a", "a", "gone", "c "])).toEqual({ heard: 2, total: 3 });
  });
});

describe("libraryVideoCount", () => {
  it("adds the foundations to every series", () => {
    expect(libraryVideoCount(10, [{ videoCount: 5 }, { videoCount: 12 }, { videoCount: 7 }])).toBe(34);
  });
});

describe("advancedPlace", () => {
  const teachings = [{ lessonId: 7, title: "One" }, { lessonId: 3, title: "Two" }, { lessonId: 9, title: "Three" }];

  it("places a teaching in the order given, with the ones either side", () => {
    expect(advancedPlace(teachings, 3)).toEqual({ position: 2, total: 3, previous: teachings[0], next: teachings[2] });
  });

  it("has nothing before the first or after the last", () => {
    expect(advancedPlace(teachings, 7)).toMatchObject({ position: 1, previous: null, next: teachings[1] });
    expect(advancedPlace(teachings, 9)).toMatchObject({ position: 3, previous: teachings[1], next: null });
  });

  it("is null for a lesson that isn't one of them", () => {
    expect(advancedPlace(teachings, 4)).toBeNull();
    expect(advancedPlace([], 4)).toBeNull();
  });
});
