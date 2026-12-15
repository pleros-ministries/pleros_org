import { describe, expect, test } from "vitest";

import { emptyMinistryNumbers } from "@/lib/community/ministry-report";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";
import { partLine } from "./model";

const activity = (kind: MemberActivity["kind"], extra: Partial<MemberActivity> = {}): MemberActivity => ({
  ...emptyMinistryNumbers(), id: 1, activityDate: "2026-12-14", kind, title: null, mode: null, platform: null, location: null, note: null, peopleCount: 0, ...extra,
});

describe("partLine (14 December 2026: pop-up reports read 0 people)", () => {
  test("discipleship counts the people saved, across the day's reports", () => {
    expect(partLine("discipleship", [activity("follow_up", { peopleCount: 2 })])).toBe("2 people followed up");
    expect(partLine("discipleship", [activity("follow_up", { peopleCount: 2 }), activity("follow_up", { peopleCount: 1 })])).toBe("3 people followed up");
    expect(partLine("discipleship", [activity("follow_up", { peopleCount: 1 })])).toBe("1 person followed up");
  });

  test("an older discipleship report counts its follow-ups when it has no names", () => {
    expect(partLine("discipleship", [activity("follow_up", { followUps: 4 })])).toBe("4 people followed up");
  });

  test("discipleship with nobody counted still says it was reported", () => {
    expect(partLine("discipleship", [activity("follow_up")])).toBe("Reported");
  });

  test("evangelism counts the people reached, then who was saved, filled or healed", () => {
    expect(partLine("evangelism", [activity("outreach", { peopleCount: 3, saved: 1 })])).toBe("3 people reached · 1 saved");
    expect(partLine("evangelism", [activity("outreach", { reachedOffline: 40, reachedOnline: 2, filled: 2, healed: 1 })])).toBe("42 people reached · 2 filled · 1 healed");
  });

  test("a broadcast with no count says so", () => {
    expect(partLine("evangelism", [activity("outreach")])).toBe("Reach not counted");
  });
});
