import { expect, it } from "vitest";

import { isPodcastGuid, isVideoKey } from "./learning-input";
import { playHref } from "./play-href";
import { chosenSeries, VIDEO_COUNT, VIDEO_SERIES, videoChoiceLine, videoLabel, videoOf, videoPlan, watchHref } from "./video-series";

const all = VIDEO_SERIES.flatMap(series => series.videos);

it("gives every video its own key, a source and a still, apart from podcast episodes", () => {
  expect(VIDEO_COUNT).toBe(34);
  expect(new Set(all.map(video => video.guid)).size).toBe(34);
  for (const video of all) {
    expect(isVideoKey(video.guid) && !isPodcastGuid(video.guid) && videoOf(video.guid) === video).toBe(true);
    expect(video.src).toMatch(/^https:/);
    expect(video.cover).toBeTruthy();
  }
});

it("plans whole series in the order chosen, leaving out what's been watched", () => {
  const [a, b] = VIDEO_SERIES as [typeof VIDEO_SERIES[number], typeof VIDEO_SERIES[number]];
  const seen = a.videos[0]!.guid, plan = videoPlan([b.id, a.id], 2, new Set([seen]));
  expect(plan.episodeGuids).toEqual([...b.videos, ...a.videos.slice(1)].map(video => video.guid));
  expect(plan.historyEpisodeGuids).toEqual([seen]);
  expect(chosenSeries(plan, new Set([seen]))).toEqual([b.id, a.id]);
  expect(() => videoPlan([], 1, new Set())).toThrow();
  expect(() => videoPlan([a.id, a.id], 1, new Set())).toThrow();
});

it("names the choice and each video plainly", () => {
  expect(videoChoiceLine(["foundations"])).toBe("Discipleship foundations");
  expect(videoChoiceLine(VIDEO_SERIES.slice(0, 3).map(item => item.id))).toBe("Discipleship foundations and 2 more");
  expect(videoLabel(all[0]!.guid)).toBe(`Discipleship foundations · ${all[0]!.title}`);
  expect(videoLabel("video:gone:1")).toBe("Video no longer available");
  expect(playHref(watchHref(all[0]!.guid))).toMatch(/^\/dashboard\/sogp\/watch\?video=.*play=1/);
});
