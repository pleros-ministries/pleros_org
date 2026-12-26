import { expect, test } from "vitest";
import { homeReportRows, homeSogpToday } from "./home";

test("canonical devotional facts never manufacture a confirmation", () => {
  const rows = homeReportRows({ devotionalCount: 3, ministryCount: 0, meetingCount: 1, declarations: [{ category: "ministry", declaration: "nil" }] });
  expect(rows.map(row => row.status)).toEqual(["Not confirmed", "Nil declared", "Reported"]);
  expect(rows.map(row => row.tone)).toEqual(["amber", "lilac", "green"]);
});
test("missing reports remain different from explicit Nil, including disabled declaration reads", () => {
  expect(homeReportRows({ devotionalCount: 0, ministryCount: 0, meetingCount: 0, declarations: [] }).map(row => row.status)).toEqual(["Not reported", "Not reported", "Not reported"]);
});
test("confirmation of an empty devotional day does not invent a Nil declaration", () => {
  const row = homeReportRows({ devotionalCount: 0, ministryCount: 0, meetingCount: 0, declarations: [{ category: "devotional", declaration: "confirmed" }] })[0];
  expect(row.status).toBe("Confirmed");
  expect(row.description).toBe("No activity logged");
});

test("after the cohort's last day, Today keeps Prayer Watch and the first teaching to catch up", () => {
  const day = (dateKey: string, dayNumber: number, done: boolean) => ({
    dateKey, kind: "weekday" as const, state: (done ? "complete" : "missed") as "complete" | "missed", prayerWatchComplete: done, review: null,
    track: { lessonId: dayNumber, dayNumber, title: `Teaching ${dayNumber}`, assessmentComplete: done, quizPassed: done, audioListened: done, accessible: true },
  });
  const days = [day("2026-10-08", 1, true), day("2026-10-09", 2, false), day("2026-10-10", 3, false)];
  const after = homeSogpToday(days, "2026-10-22");
  // The title alone, no "Track N" prefix (user, 2 December 2026).
  expect(after.teaching).toMatchObject({ dayNumber: 2, title: "Teaching 2", done: false });
  // The month runs on past the cohort (Pastor, 25 November 2026): Prayer Watch stays, ticked from the month's records.
  expect(after.prayerWatch).toEqual({ complete: false });
  expect([after.done, after.total]).toEqual([0, 3]);
  expect(homeSogpToday(days, "2026-10-22", undefined, true).prayerWatch).toEqual({ complete: true });
  // Before the cohort, Today still shows: Prayer Watch, nothing to teach yet.
  const before = homeSogpToday(days, "2026-10-01");
  expect(before.teaching).toBeNull();
  expect([before.done, before.total]).toEqual([0, 1]);
  expect(homeSogpToday(days, "2026-10-09").teaching).toMatchObject({ dayNumber: 2, title: "Teaching 2" });
});

test("catching up, a teaching heard earlier with its assessment unfinished never shows as done today", () => {
  const day = (dateKey: string, dayNumber: number, heard: boolean, assessed: boolean) => ({
    dateKey, kind: "weekday" as const, state: "missed" as const, prayerWatchComplete: false, review: null,
    track: { lessonId: dayNumber, dayNumber, title: `Teaching ${dayNumber}`, assessmentComplete: assessed, quizPassed: assessed, audioListened: heard, accessible: true },
  });
  // Day 1 heard but not assessed, day 2 not heard yet: today's teaching stays day 1, in order, and not
  // done until its assessment is; ticking a teaching heard never jumps Home to the next (Pastor, 11 December 2026).
  const days = [day("2026-09-14", 1, true, false), day("2026-09-15", 2, false, false)];
  expect(homeSogpToday(days, "2026-12-09").teaching).toMatchObject({ dayNumber: 1, done: false, heard: { listened: true } });
  // Day 1 finished: day 2.
  expect(homeSogpToday([day("2026-09-14", 1, true, true), day("2026-09-15", 2, false, false)], "2026-12-09").teaching).toMatchObject({ dayNumber: 2, done: false });
  // Everything heard: the first unfinished assessment, still not done.
  const heard = [day("2026-09-14", 1, true, false), day("2026-09-15", 2, true, true)];
  expect(homeSogpToday(heard, "2026-12-09").teaching).toMatchObject({ dayNumber: 1, done: false });
});

test("a teaching marked listened today stays today's teaching, done, until tomorrow", () => {
  const day = (dateKey: string, dayNumber: number, at: string | null, assessed: boolean) => ({
    dateKey, kind: "weekday" as const, state: "missed" as const, prayerWatchComplete: false, review: null,
    track: { lessonId: dayNumber, dayNumber, title: `Teaching ${dayNumber}`, assessmentComplete: assessed, quizPassed: assessed, audioListened: Boolean(at), audioListenedAt: at, curriculumLevel: 1, accessible: true },
  });
  // 11:30 pm UTC on the 25th is already the 26th in Lagos.
  const at = "2026-12-25T23:30:00.000Z";
  for (const assessed of [true, false]) {
    const days = [day("2026-09-14", 1, at, assessed), day("2026-09-15", 2, null, false)];
    const today = homeSogpToday(days, "2026-12-26");
    expect(today.teaching).toMatchObject({ dayNumber: 1, done: true, level: 1, heard: { listened: true } });
    expect(today.assessment).toMatchObject({ complete: assessed });
    // Tomorrow: the next one, or this one again for its assessment, no longer done.
    expect(homeSogpToday(days, "2026-12-27").teaching).toMatchObject({ dayNumber: assessed ? 2 : 1, done: false });
  }
  // A second teaching heard the same day doesn't replace the first.
  const both = [day("2026-09-14", 1, "2026-12-26T12:00:00.000Z", true), day("2026-09-15", 2, "2026-12-26T08:00:00.000Z", true), day("2026-09-16", 3, null, false)];
  expect(homeSogpToday(both, "2026-12-26").teaching).toMatchObject({ dayNumber: 2, done: true });
});
