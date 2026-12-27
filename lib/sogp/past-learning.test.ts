import { describe, expect, it } from "vitest";

import { pastLearning, type PastTrack } from "./past-learning";

const track = (level: number, order: number, listenedOn: string | null, listened = Boolean(listenedOn)): PastTrack =>
  ({ level, order, dayNumber: order, title: `Track ${order}`, listened, listenedOn, quiz: null, open: true });

describe("pastLearning", () => {
  it("lists only the levels begun, finished on the day the last teaching was heard", () => {
    const result = pastLearning({
      todayKey: "2026-12-10",
      startKey: "2026-09-14",
      tracks: [track(1, 2, "2026-09-20"), track(1, 1, "2026-09-15"), track(2, 3, "2026-10-01"), track(2, 4, null), track(3, 5, null)],
      episodeDays: [],
    });
    expect(result.levels.map(level => [level.level, level.done, level.total, level.finishedOn])).toEqual([[1, 2, 2, "2026-09-20"], [2, 1, 2, null]]);
    expect(result.levels[0]!.tracks.map(item => [item.order, item.position])).toEqual([[1, 1], [2, 2]]);
  });

  it("counts a teaching heard before dates were kept, without a finish day", () => {
    const result = pastLearning({ todayKey: "2026-12-10", startKey: "2026-09-14", tracks: [track(1, 1, null, true)], episodeDays: [] });
    expect(result.levels[0]).toMatchObject({ done: 1, total: 1, finishedOn: null });
  });

  it("lists every month from the cohort's start, newest first, with the days learnt", () => {
    const result = pastLearning({
      todayKey: "2026-12-10",
      startKey: "2026-09-14",
      tracks: [track(1, 1, "2026-09-15")],
      episodeDays: ["2026-11-02", "2026-11-02", "2026-11-03", "2026-12-01"],
    });
    expect(result.months.map(month => [month.key, month.name, month.daysLearnt])).toEqual([["2026-12", "December", 1], ["2026-11", "November", 2], ["2026-10", "October", 0], ["2026-09", "September", 1]]);
    expect(result.podcast).toEqual({ episodes: 4, firstOn: "2026-11-02", lastOn: "2026-12-01" });
  });

  it("keeps videos apart from podcast episodes, and counts their days as learnt", () => {
    const result = pastLearning({ todayKey: "2026-12-10", startKey: "2026-12-01", tracks: [], episodeDays: ["2026-12-02"], videoDays: ["2026-12-03", "2026-12-02"] });
    expect(result.videos).toEqual({ watched: 2, firstOn: "2026-12-02", lastOn: "2026-12-03" });
    expect(result.podcast.episodes).toBe(1);
    expect(result.months[0]!.daysLearnt).toBe(2);
  });
});
