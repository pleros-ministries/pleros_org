import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/db", () => ({ db: {} }));

import { listenOnlyParts } from "./lesson-progress";

describe("listenOnlyParts", () => {
  it("marks a listen-only lesson's missing parts with the listen", () => {
    expect(listenOnlyParts({ notes: false, quiz: false, written: false }, true)).toEqual({ notesRead: true, quizPassed: true, writtenApproved: true });
    expect(listenOnlyParts({ notes: false, quiz: false, written: false }, false)).toEqual({ notesRead: false, quizPassed: false, writtenApproved: false });
  });
  it("leaves the parts a lesson has to the learner", () => {
    expect(listenOnlyParts({ notes: true, quiz: true, written: true }, true)).toEqual({});
    expect(listenOnlyParts({ notes: true, quiz: true, written: false }, true)).toEqual({ writtenApproved: true });
    expect(listenOnlyParts(undefined, true)).toEqual({});
  });
});
