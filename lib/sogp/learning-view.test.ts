import { describe, expect, test } from "vitest";
import { podcastSuggestion, learningResume, moveRemainingEpisode, planDayHeardToday, traditionalDateHref } from "./learning-view";
import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";

const state: SogpLearningState = { path: "podcast_two", revision: 2, plan: { episodesPerDay: 2, episodeGuids: ["a","b","c","d"], historyEpisodeGuids: [] }, progress: { listenedEpisodeGuids: ["a"], playbackPositions: [{ episodeGuid: "b", positionSeconds: 285, revision: 1 }] } };
describe("live learning projections", () => {
  test("retains valid date-pinned teaching reminders without accepting invalid or external destinations", () => {
    expect(traditionalDateHref("2026-10-14")).toBe("/dashboard/sogp/month?month=2026-10");
    for (const date of [undefined,"2026-02-30","https://example.test","2026-10-14&other=1"]) expect(traditionalDateHref(date)).toBeNull();
  });
  test("resumes the partial first day, not a later calendar day", () => {
    expect(learningResume(state)).toEqual({ dayNumber: 1, listened: 1, total: 2, episodeGuids: ["a","b"] });
  });
  test("the plan day finished today stays, until tomorrow, instead of the next one", () => {
    const heard = (...guids: string[]) => ({ ...state, progress: { ...state.progress, listenedEpisodeGuids: guids } });
    expect(planDayHeardToday(heard("a","b"), new Set(["b"]))).toEqual({ dayNumber: 1, episodeGuids: ["a","b"] });
    // The plan's last day too, when nothing is left to resume.
    expect(planDayHeardToday(heard("a","b","c","d"), new Set(["c","d"]))).toEqual({ dayNumber: 2, episodeGuids: ["c","d"] });
    // Half a day, or a day finished earlier, leaves the plan's next day showing.
    expect(planDayHeardToday(heard("a"), new Set(["a"]))).toBeNull();
    expect(planDayHeardToday(heard("a","b"), new Set())).toBeNull();
    expect(planDayHeardToday({ ...heard("a","b"), path: "traditional" }, new Set(["a","b"]))).toBeNull();
  });
  test("finished and intentionally empty plans do not fabricate a next episode", () => {
    expect(learningResume({ ...state, progress: { ...state.progress, listenedEpisodeGuids: ["a","b","c","d"] } })).toBeNull();
    expect(learningResume({ ...state, plan: { ...state.plan!, episodeGuids: [] } })).toBeNull();
  });
  test("traditional choice never uses podcast completions as lesson credit", () => {
    expect(learningResume({ ...state, path: "traditional" })).toBeNull();
    expect(learningResume(null)).toBeNull();
  });
  test("matches approved suggestions to current catalogue identifiers without inventing unavailable episodes", () => {
    expect(podcastSuggestion([{ guid: "purpose-2", title: "The Reality of God's Purpose (Part 2)" },{ guid: "purpose-1", title: "The Reality of God’s Purpose (Part 1)" },{ guid: "other", title: "Something else" }], 1)).toEqual(["purpose-1","purpose-2"]);
  });
  test("moves only unfinished slots while completed slots remain at their original indices", () => {
    expect(moveRemainingEpisode(["a","b","c","d"],new Set(["a","c"]),1,3)).toEqual(["a","d","c","b"]);
    expect(() => moveRemainingEpisode(["a","b"],new Set(["a"]),0,1)).toThrow(/completed/i);
  });
});
