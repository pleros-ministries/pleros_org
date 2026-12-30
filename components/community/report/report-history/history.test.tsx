// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { periodOf, type ReportDay } from "@/lib/community/report-history";
import { enumerateDateKeys } from "@/lib/sogp/daily-participation";

import { HistoryHome } from "./history-home";
import { PeriodView } from "./period-view";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

const TODAY = "2026-12-18", FIRST = "2026-10-07", BASE = "/dashboard/community/report/history";
const day = (key: string): ReportDay => key === "2026-12-09" || key === TODAY ? { key, share: .5, at: null } : { key, share: 1, at: `${key}T19:42:00Z` };
const DAYS = enumerateDateKeys(FIRST, TODAY).map(day);
const link = (name: RegExp) => screen.getByRole("link", { name });

describe("HistoryHome", () => {
  beforeEach(() => { push.mockClear(); window.history.replaceState(null, "", BASE); });

  test("lists weeks, eight at first, each opening its own page", async () => {
    render(<HistoryHome days={DAYS} first={FIRST} today={TODAY} />);
    expect(screen.getAllByRole("link")).toHaveLength(8);
    expect(link(/This week/)).toHaveTextContent("14 to 18 December · 4 of 5 days reported");
    expect(link(/Last week/)).toHaveAttribute("href", `${BASE}/2026-12-07_2026-12-13`);
    await userEvent.click(screen.getByRole("button", { name: "Show earlier weeks" }));
    expect(screen.getAllByRole("link")).toHaveLength(11);
    expect(link(/7 to 11 October|5 to 11 October/)).toHaveTextContent("5 of 5 days reported");
  });

  test("switches to months and keeps that in the address", async () => {
    render(<HistoryHome days={DAYS} first={FIRST} today={TODAY} />);
    await userEvent.click(screen.getByRole("button", { name: "Months" }));
    expect(screen.getAllByRole("link").map(row => row.querySelector("b")?.textContent)).toEqual(["This month", "November", "October"]);
    expect(window.location.search).toBe("?view=months");
  });

  test("chosen dates open as their own page", async () => {
    render(<HistoryHome days={DAYS} first={FIRST} today={TODAY} />);
    await userEvent.click(screen.getByRole("button", { name: "Choose dates" }));
    await userEvent.click(screen.getByRole("button", { name: "14 December" }));
    await userEvent.click(screen.getByRole("button", { name: "3 December" }));
    await userEvent.click(screen.getByRole("button", { name: "14 December" }));
    await userEvent.click(screen.getByRole("button", { name: "Show 12 days" }));
    expect(push).toHaveBeenCalledWith(`${BASE}/2026-12-03_2026-12-14`);
  });
});

describe("PeriodView", () => {
  const view = (from: string, to: string) => render(<PeriodView period={periodOf(from, to)} days={DAYS.filter(row => row.key >= from && row.key <= to)} totals={[["Prayer Watch", "9 of 15 watches"]]} card={{ rows: [{ family: "devotion", label: "Prayer Watch", days: [true, true, false, true, null, null, null], total: "9 of 15" }], seen: "Tunde Bakare has seen 3 of your 4 reports" }} first={FIRST} today={TODAY} />);

  test("a week lists its days; today opens My reports", () => {
    view("2026-12-14", "2026-12-20");
    // A week is its report card (Pastor, 29 December 2026).
    expect(screen.getByRole("heading", { level: 1, name: "Your report card" })).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Prayer Watch.*9 of 15/ })).toBeInTheDocument();
    expect(screen.getByText("Tunde Bakare has seen 3 of your 4 reports")).toBeInTheDocument();
    expect(link(/The week before/)).toHaveAttribute("href", `${BASE}/2026-12-07_2026-12-13`);
    expect(link(/Today/)).toHaveAttribute("href", "/dashboard/community/report");
    expect(link(/Today/)).toHaveTextContent("Not reported yet");
    expect(link(/Thursday 17 December/)).toHaveAttribute("href", `${BASE}/day/2026-12-17`);
    expect(link(/Thursday 17 December/)).toHaveTextContent("Reported · 8:42 pm");
    expect(screen.queryByRole("button", { name: "Change dates" })).not.toBeInTheDocument();
  });

  test("a month lists its weeks, a one-day week opening its day", () => {
    view("2026-11-01", "2026-11-30");
    expect(screen.getByText("30 of 30 days reported")).toBeInTheDocument();
    expect(link(/^30 November/)).toHaveAttribute("href", `${BASE}/day/2026-11-30`);
    expect(link(/16 to 22 November/)).toHaveAttribute("href", `${BASE}/2026-11-16_2026-11-22`);
  });

  test("chosen dates can be changed", () => {
    view("2026-12-03", "2026-12-14");
    expect(screen.getByRole("button", { name: "Change dates" })).toBeInTheDocument();
    expect(link(/Wednesday 9 December/)).toHaveTextContent("Not reported");
  });
});
