import { expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/dashboard/sogp" }));

import { learningHeading } from "@/components/sogp/learning/learning-hub";

const hub = (patch: object) => ({ state: "active", path: "traditional", doneCount: 0, card: { done: 0, level: 1 }, ...patch }) as Parameters<typeof learningHeading>[0];

test("Learning's title welcomes you to your path, then starts or carries on today's", () => {
  expect(learningHeading(hub({}), false)).toEqual({ welcome: "You’re currently on the Level 1 Doctrinal path", line: "Start today’s teaching" });
  // Progress in another level doesn't count: each level is its own path.
  expect(learningHeading(hub({ doneCount: 5 }), false).line).toBe("Start today’s teaching");
  expect(learningHeading(hub({ doneCount: 5, card: { done: 2, total: 6, level: 1 } }), false)).toEqual({ welcome: "You’re currently on the Level 1 Doctrinal path", line: "Continue with today’s teaching" });
  expect(learningHeading(hub({ path: "podcast_two", card: { done: 3, level: 1 } }), false)).toEqual({ welcome: "You’re currently on the Podcast path", line: "Continue with today’s listening" });
  expect(learningHeading(hub({ state: "start", path: null }), false)).toEqual({ welcome: "Welcome to Learning", line: "Choose a path to begin" });
  expect(learningHeading(hub({ doneCount: 24 }), true)).toEqual({ welcome: "You’ve finished every level", line: "Here’s what’s next" });
  expect(learningHeading(hub({ path: "podcast_one", card: { done: 30, total: 30, level: 1, eyebrow: "Plan complete" } }), false)).toEqual({ welcome: "You’ve finished your plan", line: "Here’s what’s next" });
  expect(learningHeading(hub({ path: "doctrinal", planless: true }), false)).toEqual({ welcome: "You’re starting your Personalised path", line: "Pick what you’ll learn this month" });
  expect(learningHeading(hub({ card: { done: 6, total: 6, level: 2 } }), false)).toEqual({ welcome: "You’ve finished Level 2", line: "Choose your next level" });
});
