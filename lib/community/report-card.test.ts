import { describe, expect, test } from "vitest";

import { groupMeetings, heldMeetings, type LedMeetingRow } from "./oversight-meetings";
import { cardRows, lastWeek, type PeriodFacts } from "./report-card";
import { latestSeen, seenLine, weekSeenLine } from "./report-seen";

describe("the weekly report card", () => {
  test("last week is the last whole Monday to Sunday", () => {
    expect(lastWeek("2026-12-28")).toEqual({ from: "2026-12-21", to: "2026-12-27" });
    expect(lastWeek("2027-01-03")).toEqual({ from: "2026-12-21", to: "2026-12-27" });
  });

  const activity = (kind: "outreach" | "follow_up" | "prayer_meeting", activityDate: string, peopleCount = 0) => ({ kind, activityDate, peopleCount, followUps: 0, reachedOnline: 0, reachedOffline: 0 });
  const facts: PeriodFacts = {
    prayer: [{ day: "2026-12-22", watch: true }, { day: "2026-12-22", watch: true }, { day: "2026-12-23", watch: false }],
    bible: [{ day: "2026-12-22", chapters: 3 }], heard: ["2026-12-23"], online: [], onlineSince: "2026-12-11",
    activities: [activity("outreach", "2026-12-24", 2), activity("follow_up", "2026-12-24"), activity("prayer_meeting", "2026-12-25")],
  };
  test("each part against its days; days before they began or still to come don’t count", () => {
    const rows = cardRows({ from: "2026-12-21" }, { from: "2026-12-22", to: "2026-12-25" }, facts);
    const row = (label: string) => rows.find(item => item.label === label)!;
    expect(row("Prayer Watch")).toMatchObject({ days: [null, true, true, false, false, null, null], total: "2 of 12" });
    expect(row("Bible reading").total).toBe("3 chapters");
    expect(row("Evangelism").total).toBe("2 people");
    expect(row("Discipleship").total).toBe("1 day");
    expect(row("Online ministry").total).toBe("None");
    expect(row("Meetings")).toMatchObject({ family: "meetings", total: "1 meeting" });
  });
  test("a week before Online ministry existed leaves it out", () => {
    expect(cardRows({ from: "2026-11-30" }, { from: "2026-11-30", to: "2026-12-06" }, facts).map(row => row.label)).not.toContain("Online ministry");
  });
});

describe("report seen", () => {
  const seen = (...names: string[]) => names.map(name => ({ name }));
  test("names who saw it, never when", () => {
    expect(seenLine(seen("Tunde Bakare"))).toBe("Seen by Tunde Bakare");
    expect(seenLine(seen("Tunde Bakare", "Ada Obi"))).toBe("Seen by Tunde Bakare and Ada Obi");
    expect(seenLine(seen("Tunde Bakare", "Ada Obi", "Musa Ibrahim"))).toBe("Seen by Tunde Bakare and 2 others");
  });
  test("a week counts the reports seen", () => {
    const week = new Map([["2026-12-21", seen("Tunde Bakare")], ["2026-12-22", seen("Tunde Bakare", "Ada Obi")]]);
    expect(weekSeenLine(week, 6)).toBe("Tunde Bakare has seen 2 of your 6 reports");
    expect(weekSeenLine(week, 2)).toBe("Tunde Bakare has seen all 2 of your reports");
    expect(weekSeenLine(new Map(), 6)).toBeNull();
  });
  test("Community Home says today’s, then yesterday’s", () => {
    const days = new Map([["2026-12-28", seen("Tunde Bakare")]]);
    expect(latestSeen(days, "2026-12-29", "2026-12-28")).toBe("Yesterday’s seen by Tunde Bakare");
    expect(latestSeen(days, "2026-12-28", "2026-12-27")).toBe("Seen by Tunde Bakare");
    expect(latestSeen(days, "2026-12-27", "2026-12-26")).toBeNull();
  });
});

describe("meetings held", () => {
  const row = (extra: Partial<LedMeetingRow>): LedMeetingRow => ({ activityId: 1, userId: "a", day: "2026-12-29", kind: "prayer_meeting", title: null, location: null, startsAt: "18:00:00", endsAt: "19:30:00", workers: 4, members: 14, ...extra });
  const people = new Map([["a", { name: "Funmi Lawal", groupName: "Campus fellowship" }], ["b", { name: "Funmi Lawal", groupName: null }]]);
  const held = heldMeetings([row({ activityId: 4, day: "2026-12-27", userId: "b", kind: "teaching_meeting", title: "Faith that works" }), row({}), row({ activityId: 2, userId: "me", startsAt: "06:00:00", endsAt: "07:00:00" })], people, "me");
  test("newest day first, then by time, the viewer’s own as You", () => {
    expect(held.map(item => item.id)).toEqual([2, 1, 4]);
    expect(held[0]!.leader).toBe("You");
    expect(held[1]).toMatchObject({ kind: "Prayer meeting", prayer: true, time: "6 pm to 7:30 pm", length: "1 hr 30 min", group: "Campus fellowship" });
  });
  test("grouped by type, or by leader, two people of one name kept apart", () => {
    expect(groupMeetings(held, "type").map(group => [group.name, group.meetings.length])).toEqual([["Prayer meeting", 2], ["Teaching meeting", 1]]);
    expect(groupMeetings(held, "leader").map(group => [group.name, group.meetings.length])).toEqual([["Funmi Lawal", 1], ["Funmi Lawal", 1], ["You", 1]]);
  });
});
