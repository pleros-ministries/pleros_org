// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";

import { parseLessonPosition, rawLessonPosition, saveLessonPosition } from "./lesson-position";
import { forgetPlay, playHref } from "./play-href";

describe("play in one tap", () => {
  it("asks only the lesson and listening pages to start", () => {
    expect(playHref("/dashboard/sogp/course/day/9")).toBe("/dashboard/sogp/course/day/9?play=1");
    expect(playHref("/dashboard/sogp/listen?day=3")).toBe("/dashboard/sogp/listen?day=3&play=1");
    for (const href of ["/dashboard/sogp/path", "/dashboard/podcast", "/dashboard/sogp/course/day/9/quiz", "#"]) expect(playHref(href)).toBe(href);
  });
  it("forgets the ask, keeping the rest of the address", () => {
    window.history.replaceState(null, "", "/dashboard/sogp/listen?day=3&play=1");
    forgetPlay();
    expect(window.location.search).toBe("?day=3");
  });
});

describe("where a teaching stopped", () => {
  beforeEach(() => window.localStorage.clear());
  const place = () => parseLessonPosition(rawLessonPosition("a.mp3"));
  it("keeps a place part-way, and none at the very start or the end", () => {
    saveLessonPosition("a.mp3", 600.4, 2880);
    expect(place()).toEqual({ seconds: 600, duration: 2880 });
    expect(rawLessonPosition("b.mp3")).toBeNull();
    saveLessonPosition("a.mp3", 2, 2880);
    expect(place()).toBeNull();
    saveLessonPosition("a.mp3", 600, 2880);
    saveLessonPosition("a.mp3", 2860, 2880);
    expect(place()).toBeNull();
  });
  it("ignores a length that isn't known yet, and anything unreadable", () => {
    saveLessonPosition("a.mp3", 600, Number.NaN);
    expect(place()).toBeNull();
    expect(parseLessonPosition("{nope")).toBeNull();
  });
});
