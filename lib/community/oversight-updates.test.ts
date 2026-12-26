import { describe, expect, test } from "vitest";

import { buildOversightUpdates, isOversightUpdateKey, stoppedAfter } from "./oversight-updates";

const base = { today: "2026-12-26", underId: null, people: [], own: [], leaders: [], left: [], done: new Set<string>() };
const person = (reportedDays: string[]) => ({ userId: "u1", name: "Tolu Adebayo", groupName: "Campus fellowship", reportedDays });

describe("stoppedAfter", () => {
  test("three whole missed days, never counting today", () => {
    expect(stoppedAfter(["2026-12-20", "2026-12-22"], "2026-12-26")).toBe("2026-12-22");
    expect(stoppedAfter(["2026-12-23"], "2026-12-26")).toBeNull();
  });
  test("someone who never reported hasn't stopped", () => expect(stoppedAfter([], "2026-12-26")).toBeNull());
});

describe("buildOversightUpdates", () => {
  test("a person who stopped, with the real last day", () => {
    expect(buildOversightUpdates({ ...base, people: [person(["2026-12-21"])] })).toEqual([expect.objectContaining({
      key: "quiet:u1:2026-12-21", title: "Tolu Adebayo has stopped reporting", detail: "Last report Monday 21 December · Campus fellowship", done: false,
    })]);
  });
  test("ticked off stays off, until they report and stop again", () => {
    const done = new Set(["quiet:u1:2026-12-10"]);
    expect(buildOversightUpdates({ ...base, done, people: [person(["2026-12-10"])] })[0]!.done).toBe(true);
    expect(buildOversightUpdates({ ...base, done, people: [person(["2026-12-10", "2026-12-20"])] })[0]!.done).toBe(false);
  });
  test("your own questions open in the group; a leader's open the waiting page; oldest first", () => {
    const rows = buildOversightUpdates({ ...base,
      own: [{ groupId: 92, groupName: "Campus fellowship", waiting: 1, oldestAt: "2026-11-27T10:00:00Z", latestId: 5 }],
      leaders: [{ userId: "l1", name: "Grace Eze", waiting: 2, oldestAt: "2026-11-03T10:00:00Z", latestId: 4 }],
      left: [{ membershipId: 7, name: "Amaka Obi", groupId: 92, groupName: "Campus fellowship", at: "2026-12-25T10:00:00Z" }] });
    expect(rows.map(row => [row.title, row.href])).toEqual([
      ["Grace Eze has 2 questions to answer", "/dashboard/community/oversight/questions"],
      ["1 question for you to answer", "/dashboard/community/discipleship/92?tab=checkins"],
      ["Amaka Obi left Campus fellowship", "/dashboard/community/discipleship/92"],
    ]);
    expect(rows.every(row => isOversightUpdateKey(row.key))).toBe(true);
  });
  test("joined can no longer be ticked", () => expect(isOversightUpdateKey("joined:9")).toBe(false));
});
