import { expect, test, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }), usePathname: () => "/dashboard/sogp" }));

import { learningHeading } from "@/components/sogp/learning/learning-hub";

const hub = (patch: object) => ({ state: "active", path: "traditional", doneCount: 0, card: { done: 0, level: 1 }, ...patch }) as Parameters<typeof learningHeading>[0];

test("Learning's title welcomes you to your path, then starts or carries on today's", () => {
  expect(learningHeading(hub({}), null, false)).toEqual({ welcome: "You’re currently on Level 1 of the Doctrinal path", line: "Start today’s teaching" });
  expect(learningHeading(hub({ doneCount: 5 }), null, false)).toEqual({ welcome: "You’re currently on Level 1 of the Doctrinal path", line: "Continue with today’s teaching" });
  expect(learningHeading(hub({ path: "podcast_two", card: { done: 3, level: 1 } }), null, false)).toEqual({ welcome: "You’re currently on the Podcast path", line: "Continue with today’s listening" });
  expect(learningHeading(hub({ state: "start", path: null }), null, false)).toEqual({ welcome: "Welcome to Learning", line: "Choose a path to begin" });
  expect(learningHeading(hub({ doneCount: 24 }), null, true)).toEqual({ welcome: "You’ve finished SOGP", line: "Here’s what’s next" });
});
