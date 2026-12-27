import { describe, expect, it } from "vitest";

import { followedTeaching } from "@/lib/dashboard/followed-teaching";

import { followedEpisodes, followedWeek, followingSince, newEpisodeToday, newTodayNote, podcastChoiceLine } from "./podcast-follow";
import { replacePodcastPlan } from "./podcast-plan";

// Thursday 24 December 2026 back to Monday, newest first as the feed lists them.
const feed = [["thu", "2026-12-24", 4], ["wed", "2026-12-23", 3], ["tue", "2026-12-22", 2], ["mon", "2026-12-21", 1], ["old", "2026-12-19", 0]]
  .map(([guid, released, part]) => ({ guid: String(guid), released: String(released), title: `Spiritual Assignment (Part ${part})`, duration: "00:16:10" }));
const today = (over: Partial<Parameters<typeof newEpisodeToday>[0]>) => newEpisodeToday({ episodes: feed, since: "2026-12-21", listened: new Set(), heardToday: new Set(), todayKey: "2026-12-24", minutesNow: 600, ...over });

describe("the new episode to hear today", () => {
  it("is the one out today, and stays once heard", () => {
    expect(today({})).toMatchObject({ kind: "episode", episode: { guid: "thu" }, heard: false, missed: false });
    expect(today({ listened: new Set(["thu"]), heardToday: new Set(["thu"]) })).toMatchObject({ episode: { guid: "thu" }, heard: true });
  });
  it("waits in the morning, then says none came out", () => {
    expect(today({ todayKey: "2026-12-25", minutesNow: 6 * 60 })).toEqual({ kind: "waiting" });
    expect(today({ todayKey: "2026-12-25", minutesNow: 13 * 60 })).toEqual({ kind: "none" });
  });
  it("on Sunday is the first missed this week, never one from before they followed", () => {
    const sunday = "2026-12-27", heard = new Set(["mon", "wed", "thu"]);
    expect(today({ todayKey: sunday, listened: heard })).toMatchObject({ episode: { guid: "tue" }, missed: true });
    // Heard today, it stays rather than giving way to another missed one.
    expect(today({ todayKey: sunday, listened: new Set(["mon", "tue"]), heardToday: new Set(["tue"]) })).toMatchObject({ episode: { guid: "tue" }, heard: true });
    expect(today({ todayKey: sunday, listened: new Set(["mon", "tue", "wed", "thu"]) })).toEqual({ kind: "sunday" });
    expect(today({ todayKey: sunday, since: sunday })).toEqual({ kind: "sunday" });
    expect(newTodayNote({ kind: "sunday" })).toBe("No new episode on Sundays");
  });
  it("begins the day they followed, and only on the podcast path", () => {
    expect(followedEpisodes(feed, "2026-12-23").map(item => item.guid)).toEqual(["wed", "thu"]);
    expect(followingSince({ path: "traditional", followsNewSince: "2026-12-21" })).toBeNull();
    expect(followingSince({ path: "podcast_one", followsNewSince: "2026-12-21" })).toBe("2026-12-21");
  });
  it("lays the week out Monday to Saturday, with days to come", () => {
    const week = followedWeek({ episodes: feed, since: "2026-12-22", listened: new Set(["tue"]), todayKey: "2026-12-24" });
    expect(week.map(day => [day.dateKey.slice(8), day.episode?.part ?? null, day.heard])).toEqual([["22", "Part 2", true], ["23", "Part 3", false], ["24", "Part 4", false], ["25", null, false], ["26", null, false]]);
  });
});

describe("Hearing the word when following", () => {
  const plan = { title: "Faith Stand · Part 1", href: "/listen?day=1", done: false, plan: { guids: ["f1"], revision: 3 } };
  it("is one plain row for the new episode alone, and both apart with a past one", () => {
    expect(followedTeaching(today({}), null, 3)).toEqual({ title: "Spiritual Assignment · Part\u00a04", href: "/dashboard/sogp/listen?episode=thu", done: false, plan: { guids: ["thu"], revision: 3 } });
    expect(followedTeaching(today({}), plan, 3)?.items?.map(item => item.line)).toEqual(["New today · 16 min", "Past episode"]);
  });
  it("stays open while today's is still to come, and doesn't count when nothing is out", () => {
    expect(followedTeaching({ kind: "waiting" }, { ...plan, done: true }, 3)).toMatchObject({ done: false, waiting: true });
    expect(followedTeaching({ kind: "sunday" }, { ...plan, done: true }, 3)).toMatchObject({ done: true });
    expect(followedTeaching({ kind: "sunday" }, null, 3)).toMatchObject({ items: [], optional: true });
    expect(followedTeaching({ kind: "waiting" }, null, 3)).toMatchObject({ items: [], optional: false });
  });
});

describe("changing the episodes", () => {
  it("queues the new ones, and keeps what was heard as history, once", () => {
    const progress = { listenedEpisodeGuids: new Set(["a", "b", "x"]), playbackPositionSeconds: new Map() };
    expect(replacePodcastPlan({ episodesPerDay: 1, episodeGuids: ["b", "c"], historyEpisodeGuids: ["a"] }, ["b", "x", "y", "z"], 2, progress))
      .toEqual({ episodesPerDay: 2, episodeGuids: ["y", "z"], historyEpisodeGuids: ["a", "b"] });
  });
  it("says what was chosen in one line", () => {
    expect(podcastChoiceLine(true, ["Faith Stand (Part 2)", "Faith Stand (Part 3)", "The Hidden Man (Part 1)"])).toBe("New episodes · Faith Stand, then The Hidden Man");
    expect(podcastChoiceLine(true, [])).toBe("New episodes");
    expect(podcastChoiceLine(false, ["A (Part 1)", "B (Part 1)", "C (Part 1)"])).toBe("A and 2 more");
  });
});
