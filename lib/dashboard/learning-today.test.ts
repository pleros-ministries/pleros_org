import { describe, expect, it } from "vitest";

import { learningCount, learningHeading, minutesLeft, type LearningToday } from "./learning-today";

const listen = (listened = false, href = "/a") => ({ title: "Bibliology", line: "", href, listened, mark: null });
const teaching = (patch: Partial<LearningToday> = {}): LearningToday => ({ noun: "teaching", listens: [listen()], assessment: { done: false, href: "#" }, written: { done: false, href: "#" }, note: null, about: null, ...patch });
const heading = (patch: Partial<Parameters<typeof learningHeading>[0]> = {}) => learningHeading({ state: "active", planless: false, finished: null, today: teaching(), started: false, ...patch });

describe("Learning's welcome", () => {
  it("offers today's teaching, then carries on with it once anything is done or under way", () => {
    expect(heading()).toEqual({ title: "Here’s today’s teaching for you", line: "0 of 3 done" });
    expect(heading({ started: true }).title).toBe("Carry on with today’s teaching");
    expect(heading({ today: teaching({ listens: [listen(true)] }) })).toEqual({ title: "Carry on with today’s teaching", line: "1 of 3 done" });
  });
  it("says so when today is done, a level's end included", () => {
    const done = teaching({ listens: [listen(true)], assessment: { done: true, href: "#" }, written: null });
    expect(learningCount(done)).toEqual({ done: 2, total: 2 });
    expect(heading({ today: done })).toEqual({ title: "You’re all done for today", line: "Well done" });
    expect(heading({ today: null, finished: "levels" }).title).toBe("You’ve finished every level");
    expect(heading({ today: null, finished: "plan" }).title).toBe("You’ve finished your plan");
  });
  it("speaks of listening when there are several episodes, and keeps the note on one still to come", () => {
    const podcast = teaching({ noun: "episode", assessment: null, written: null });
    expect(heading({ today: podcast }).title).toBe("Here’s today’s episode for you");
    expect(heading({ today: { ...podcast, listens: [listen(), listen(false, "/b")] } }).title).toBe("Here’s today’s listening for you");
    const pair = { ...listen(), mark: { kind: "plan" as const, guids: ["a", "b"], revision: 1 } };
    expect(heading({ today: { ...podcast, listens: [pair] } }).title).toBe("Here’s today’s listening for you");
    const note = "Today’s new episode comes out this morning";
    expect(heading({ today: { ...podcast, note } }).line).toBe(`0 of 1 done · ${note}`);
    expect(heading({ today: { ...podcast, listens: [], note } })).toEqual({ title: "You’re up to date", line: note });
  });
  it("speaks of videos on the Video series path", () => {
    const video = teaching({ noun: "video", assessment: null, written: null });
    expect(heading({ today: video }).title).toBe("Here’s today’s video for you");
    expect(heading({ today: { ...video, listens: [listen(), listen(false, "/b")] } }).title).toBe("Here are today’s videos for you");
    expect(heading({ today: null, finished: "videos" }).title).toBe("You’ve watched them all");
  });
  it("asks for a path or a plan first, and never offers a teaching to someone withdrawn", () => {
    expect(heading({ state: "start", today: null }).title).toBe("Choose a path to begin");
    expect(heading({ planless: true, today: null }).title).toBe("Pick what you’ll listen to");
    expect(heading({ state: "preparing", today: null }).title).toBe("Your teachings open soon");
    expect(heading({ state: "withdrawn", today: null }).title).toBe("Your history is still here");
  });
  it("counts what's left of a recording in minutes, never none", () => {
    expect(minutesLeft({ seconds: 1020, duration: 2880 })).toBe("31 min left");
    expect(minutesLeft({ seconds: 2870, duration: 2880 })).toBe("1 min left");
  });
});
