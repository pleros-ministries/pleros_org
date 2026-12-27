import { expect, it } from "vitest";

import { discipleshipFoundationsVideos } from "./discipleship-foundations-content";

it("plays every foundations video, and shows its cover, from Cloudflare", () => {
  expect(discipleshipFoundationsVideos).toHaveLength(10);
  for (const video of discipleshipFoundationsVideos) {
    expect(video.href).toBe(`https://media.pleros.org/videos/discipleship-foundations/${video.id}/master.m3u8`);
    expect(video.thumbnailSrc).toBe(`https://media.pleros.org/videos/discipleship-foundations/${video.id}/cover.jpg`);
  }
});
