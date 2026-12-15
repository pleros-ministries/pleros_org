import { describe, expect, test } from "vitest";

import { dayShare, findPeople, isComplete, missedDays, reportTime, sortByStatus, type ReportPerson } from "./oversight-reports";

const person = (name: string, extra: Partial<ReportPerson> = {}): ReportPerson => ({ userId: name, name, reported: false, at: null, missed: 0, groupName: null, ...extra });

describe("isComplete (user, 14 December 2026: reported means every part answered)", () => {
  test("every part answered, by a report or a nil, is complete", () => {
    expect(isComplete({ devotional: "reported", ministry: "nil", meetings: "reported" })).toBe(true);
  });
  test("a part still missing is not", () => {
    expect(isComplete({ devotional: "reported", ministry: "missing", meetings: "reported" })).toBe(false);
    expect(isComplete(undefined)).toBe(false);
  });
});

describe("missedDays", () => {
  const done = new Map([["2026-12-13", new Set(["a"])], ["2026-12-12", new Set<string>()], ["2026-12-11", new Set(["b"])], ["2026-12-10", new Set(["b"])]]);
  const days = ["2026-12-13", "2026-12-12", "2026-12-11", "2026-12-10"];
  test("counts the days in a row without a full report, newest first", () => {
    expect(missedDays("a", days, done)).toBe(0);
    expect(missedDays("b", days, done)).toBe(2);
    expect(missedDays("c", days, done)).toBe(4);
  });
});

describe("dayShare", () => {
  test("is the share of people with a full report, 0 with nobody", () => {
    expect(dayShare(["a", "b", "c", "d"], new Set(["a", "c"]))).toBe(0.5);
    expect(dayShare([], new Set())).toBe(0);
  });
});

describe("sortByStatus", () => {
  test("not yet first by name, then reported by time", () => {
    const people = [person("Tolu", { reported: true, at: "2026-12-14T19:42:00Z" }), person("Musa"), person("Grace", { reported: true, at: "2026-12-14T18:58:00Z" }), person("Chinedu")];
    expect(people.sort(sortByStatus).map(row => row.name)).toEqual(["Chinedu", "Musa", "Grace", "Tolu"]);
  });
});

describe("reportTime", () => {
  test("reads as Lagos time", () => {
    expect(reportTime("2026-12-14T19:42:00Z")).toBe("8:42 pm");
    expect(reportTime("2026-12-14T11:05:00Z")).toBe("12:05 pm");
  });
});

describe("findPeople (names only, full matches first)", () => {
  const people = [person("Adeola Tolu"), person("Tolu Adebayo"), person("Kemi Okafor"), person("Tolulope Bello")];
  test("matches the start of any name, every word typed", () => {
    expect(findPeople(people, "tolu").map(row => row.name)).toEqual(["Adeola Tolu", "Tolu Adebayo", "Tolulope Bello"]);
    expect(findPeople(people, "tolu adeb").map(row => row.name)).toEqual(["Tolu Adebayo"]);
  });
  test("a full first name ranks above a longer one it starts", () => {
    expect(findPeople([person("Tolulope Bello"), person("Tolu Adebayo")], "tolu").map(row => row.name)).toEqual(["Tolu Adebayo", "Tolulope Bello"]);
  });
  test("an empty search keeps everyone in order", () => {
    expect(findPeople(people, "  ")).toEqual(people);
  });
});
