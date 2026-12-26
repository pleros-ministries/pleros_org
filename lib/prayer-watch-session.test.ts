import { expect, test } from "vitest";

import { isLoggablePrayerSession, isPrayerWatchSession, prayerSessionsLine, prayerTimeProblem } from "./prayer-watch-session";

test("accepts only loggable Prayer Watch sessions", () => {
  expect(isPrayerWatchSession("morning")).toBe(true);
  expect(isPrayerWatchSession("afternoon")).toBe(true);
  expect(isPrayerWatchSession("evening")).toBe(true);
  expect(isPrayerWatchSession("unspecified")).toBe(false);
  expect(isPrayerWatchSession("midnight")).toBe(false);
});

test("Another time is loggable on reports while Prayer Watch sessions stay three", () => {
  expect(isLoggablePrayerSession("unspecified")).toBe(true);
  expect(isLoggablePrayerSession("morning")).toBe(true);
  expect(isLoggablePrayerSession("midnight")).toBe(false);
  expect(isPrayerWatchSession("unspecified")).toBe(false);
});

test("the day's line shows the times prayed under Another time", () => {
  expect(prayerSessionsLine(["morning"])).toBe("morning");
  expect(prayerSessionsLine(["morning", "unspecified"])).toBe("morning, another time");
  expect(prayerSessionsLine(["unspecified"], ["22:15", "06:05"])).toBe("6:05 am, 10:15 pm");
  expect(prayerSessionsLine(["evening", "unspecified"], ["13:00"])).toBe("evening, 1:00 pm");
  // From a start to an end (user, 26 December 2026); times saved before that keep their start only.
  expect(prayerSessionsLine(["morning", "unspecified"], ["22:15-23:00", "11:30-12:15"])).toBe("morning, 11:30 am to 12:15 pm, 10:15 to 11:00 pm");
  expect(prayerSessionsLine([])).toBeNull();
});

test("a time of prayer needs a start and a later end; past midnight is fine", () => {
  expect(prayerTimeProblem("22:15", "23:00")).toBeNull();
  expect(prayerTimeProblem("23:30", "00:30")).toBeNull();
  expect(prayerTimeProblem("", "23:00")).toBe("Choose when you started praying.");
  expect(prayerTimeProblem("22:15", "")).toBe("Choose when you finished praying.");
  expect(prayerTimeProblem("22:15", "22:15")).toBe("The end needs to be later than the start.");
  expect(prayerTimeProblem("22:15", null)).toBeNull();
});
