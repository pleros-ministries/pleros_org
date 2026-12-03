import { describe, expect, it } from "vitest";

import { doctrinalOrder, doctrinalPicks } from "./doctrinal-order";

const track = (id: number, dayNumber: number) => ({ lesson: { id }, dayNumber });
const tracks = [track(3, 3), track(1, 1), track(2, 2)];

describe("doctrinalOrder", () => {
  it("follows the suggested order, day by day, without picks", () => {
    expect(doctrinalOrder(tracks, { path: "traditional", plan: null }).map(t => t.lesson.id)).toEqual([1, 2, 3]);
  });
  it("follows the learner's own picks in their order", () => {
    const state = { path: "traditional", plan: { historyEpisodeGuids: [], episodeGuids: ["lesson:3", "lesson:1"] } };
    expect(doctrinalPicks(state)).toEqual([3, 1]);
    expect(doctrinalOrder(tracks, state).map(t => t.lesson.id)).toEqual([3, 1]);
  });
  it("ignores a plan that isn't the Doctrinal path's", () => {
    expect(doctrinalPicks({ path: "doctrinal", plan: { historyEpisodeGuids: [], episodeGuids: ["lesson:3"] } })).toBeNull();
    expect(doctrinalPicks({ path: "traditional", plan: { historyEpisodeGuids: [], episodeGuids: ["episode-guid"] } })).toBeNull();
  });
});
