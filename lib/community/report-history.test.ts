import { describe, expect, it } from "vitest";

import { countedDays, listsDays, parsePeriod, periodOf, periodsSince, periodTitle, rangeLabel, reportedAt, reportedIn, reportedLine, weeksWithin } from "./report-history";

const TODAY = "2026-12-18"; // A Friday.
const FIRST = "2026-10-07"; // A Wednesday.

describe("report history", () => {
  it("lists every week back to the first report's, newest first", () => {
    const weeks = periodsSince("weeks", FIRST, TODAY);
    expect(weeks).toHaveLength(11);
    expect(weeks[0]).toEqual({ from: "2026-12-14", to: "2026-12-20", kind: "week" });
    expect(weeks.at(-1)).toEqual({ from: "2026-10-05", to: "2026-10-11", kind: "week" });
    expect(weeks.slice(0, 3).map(week => periodTitle(week, TODAY))).toEqual(["This week", "Last week", "30 November to 6 December"]);
  });

  it("lists every month, naming the year once it isn't this one", () => {
    expect(periodsSince("months", FIRST, TODAY).map(month => periodTitle(month, TODAY))).toEqual(["This month", "November", "October"]);
    expect(periodsSince("months", "2026-11-20", "2027-01-31").map(month => periodTitle(month, "2027-01-31"))).toEqual(["This month", "December 2026", "November 2026"]);
  });

  it("counts from the first report to today only", () => {
    expect(countedDays(periodOf("2026-10-05", "2026-10-11"), FIRST, TODAY)).toEqual({ from: FIRST, to: "2026-10-11" });
    expect(countedDays(periodOf("2026-12-14", "2026-12-20"), FIRST, TODAY)).toEqual({ from: "2026-12-14", to: TODAY });
    expect(countedDays(periodOf("2026-09-01", "2026-09-30"), FIRST, TODAY)).toBeNull();
    expect(countedDays(periodOf("2027-01-01", "2027-01-31"), FIRST, TODAY)).toBeNull();
  });

  it("reads a week, a month or chosen dates from the address, and nothing else", () => {
    expect(parsePeriod("2026-12-07_2026-12-13")?.kind).toBe("week");
    expect(parsePeriod("2026-11-01_2026-11-30")?.kind).toBe("month");
    expect(parsePeriod("2026-12-03_2026-12-14")?.kind).toBe("dates");
    for (const bad of ["", "2026-12-07", "2026-12-14_2026-12-03", "2026-02-30_2026-03-02", "2026-12-07_2026-12-13_1", "x_y"]) expect(parsePeriod(bad)).toBeNull();
  });

  it("cuts a month's weeks to the month, so they add up to it", () => {
    const weeks = weeksWithin("2026-11-01", "2026-11-30");
    expect(weeks.map(week => rangeLabel(week.from, week.to))).toEqual(["30 November", "23 to 29 November", "16 to 22 November", "9 to 15 November", "2 to 8 November", "1 November"]);
    expect(rangeLabel("2026-12-28", "2027-01-03")).toBe("28 December 2026 to 3 January 2027");
  });

  it("lists days up to a fortnight", () => {
    expect(listsDays("2026-12-01", "2026-12-14")).toBe(true);
    expect(listsDays("2026-12-01", "2026-12-15")).toBe(false);
  });

  it("counts finished days only, and says when in Lagos time", () => {
    const days = [{ key: "2026-12-07", share: 1, at: "2026-12-07T19:42:00Z" }, { key: "2026-12-08", share: .5, at: null }];
    expect(reportedLine(reportedIn(days, "2026-12-07", "2026-12-13"))).toBe("1 of 2 days reported");
    expect(reportedLine(reportedIn(days, "2026-12-07", "2026-12-07"))).toBe("1 of 1 day reported");
    expect(reportedAt({ key: "2026-12-07", at: "2026-12-07T19:42:00Z" })).toBe("Reported · 8:42 pm");
    // Finished two days later, or just after midnight in Lagos.
    expect(reportedAt({ key: "2026-12-07", at: "2026-12-09T09:00:00Z" })).toBe("Reported · 9 December");
    expect(reportedAt({ key: "2026-12-07", at: "2026-12-07T23:30:00Z" })).toBe("Reported · 8 December");
  });
});
