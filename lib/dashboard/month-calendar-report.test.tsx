import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

vi.mock("@/components/dashboard/month/day-report-sheet", () => ({ useDayReportSheet: () => ({ start: vi.fn(), loading: null, error: null, sheet: null }) }));

import { MonthCalendar } from "@/components/dashboard/month/month-calendar";
import type { CalendarDay } from "@/lib/learning/month-calendar";

// What's missing on a day links to My reports for that day while it can still be reported (user, 2 December 2026).
test("an unrecorded Prayer Watch or Bible reading links to My reports for that day", () => {
  const render = (reportDays: string[] | null, days = {}) => renderToStaticMarkup(<MonthCalendar monthKey="2026-12" todayKey="2026-12-02" days={days} reportDays={reportDays} selectToday />);

  const open = render(["2026-12-02", "2026-12-01"]);
  expect(open.match(/href="\/dashboard\/community\/report\?day=2026-12-02"/g)).toHaveLength(2);
  expect(open).toContain("Report it");

  // Without My reports, the Prayer Watch page records both for that date.
  const page = render(null);
  expect(page).toContain('href="/dashboard/prayer-watch?date=2026-12-02"');
  expect(page).toContain('href="/dashboard/prayer-watch?date=2026-12-02&amp;tab=bible"');
  expect(page).not.toContain("/dashboard/community/report");

  // Nothing missing: no link.
  expect(render(["2026-12-02"], { "2026-12-02": { dateKey: "2026-12-02", learning: null, prayer: 1, bible: true } })).not.toContain("Report it");
});

test("Home opens today as only what's still to do", () => {
  const render = (day: Partial<CalendarDay>) => renderToStaticMarkup(<MonthCalendar monthKey="2026-12" todayKey="2026-12-02" days={{ "2026-12-02": { dateKey: "2026-12-02", learning: null, prayer: null, bible: false, ...day } as CalendarDay }} reportDays={["2026-12-02"]} selectToday pendingToday />);

  const some = render({ learning: { title: "Gospel: The Word of Truth", meta: "Level 1 · track 1", done: true }, prayer: 0, bible: false });
  expect(some).toContain("Catch up on your pending tasks for the day");
  expect(some).not.toContain("Gospel: The Word of Truth");
  expect(some).toContain("Prayer Watch");
  expect(some).toContain("Bible reading");

  expect(render({ learning: { title: "x", meta: "", done: true }, prayer: 1, bible: true })).toContain("All done for today");
});
