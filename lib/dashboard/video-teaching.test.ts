import { expect, it } from "vitest";

import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import { VIDEO_SERIES, videoPlan } from "@/lib/sogp/video-series";

import { videosToday, videoTeaching } from "./video-teaching";

const guids = VIDEO_SERIES[0]!.videos.map(video => video.guid);
const state = (perDay: 1 | 2, watched: string[]): SogpLearningState => ({ path: "video", revision: 5, plan: { ...videoPlan(["foundations"], perDay, new Set()) }, progress: { listenedEpisodeGuids: watched, playbackPositions: [] } });

it("gives today's video, and keeps the one watched today until tomorrow", () => {
  expect(videoTeaching(state(1, []), new Set())).toMatchObject({ done: false, watch: true, plan: { guids: [guids[0]], revision: 5 } });
  expect(videoTeaching(state(1, [guids[0]!]), new Set([guids[0]!]))).toMatchObject({ done: true, plan: { guids: [guids[0]] } });
  expect(videoTeaching(state(1, [guids[0]!]), new Set())).toMatchObject({ done: false, plan: { guids: [guids[1]] } });
});

it("plays and ticks two a day apart", () => {
  const teaching = videoTeaching(state(2, [guids[0]!]), new Set([guids[0]!]));
  expect(teaching?.done).toBe(false);
  expect(teaching?.items?.map(item => [item.mark.guids[0], item.listened])).toEqual([[guids[0], true], [guids[1], false]]);
});

it("has nothing once every video is watched, or on another path", () => {
  expect(videoTeaching(state(1, guids), new Set())).toBeNull();
  expect(videosToday({ ...state(1, []), path: "podcast_one" }, new Set())).toEqual([]);
});
