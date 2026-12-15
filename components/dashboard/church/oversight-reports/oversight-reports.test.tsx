// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { OversightReportsView } from "@/lib/db/queries/oversight-reports";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard/community/oversight/reports", useRouter: () => ({ prefetch: vi.fn(), push: vi.fn(), refresh: vi.fn() }) }));
const action = vi.hoisted(() => vi.fn());
vi.mock("@/app/(site)/dashboard/community/_actions/oversight-actions", () => ({ getOversightPersonDayAction: action }));

import { GroupReportsView, NotYetView, ReportsHome } from "./views";

const TODAY = "2026-12-14";
// Sample people only.
const person = (name: string, extra: Partial<OversightReportsView["people"][number]> = {}) => ({ userId: name.toLowerCase().replace(/\s/g, "-"), name, reported: false, at: null, missed: 0, groupName: "Campus fellowship", ...extra });
const VIEW: OversightReportsView = {
  role: "leader", today: TODAY, day: TODAY, sub: "4 groups you lead · 6 people in all", updates: 0, others: 0, group: null,
  days: ["08", "09", "10", "11", "12", "13", "14"].map((date, index) => ({ key: `2026-12-${date}`, share: index / 10 })),
  people: [person("Musa Ibrahim", { missed: 3 }), person("Chinedu Obi"), person("Sola Ajayi", { missed: 7, groupName: "Thursday Bible study" }),
    person("Grace Eze", { reported: true, at: "2026-12-14T18:58:00Z" }), person("Tolu Adebayo", { reported: true, at: "2026-12-14T19:42:00Z" }), person("Kemi Okafor", { reported: true, at: "2026-12-14T20:05:00Z" })],
  groups: [{ id: 1, name: "Campus fellowship", left: 2, total: 5 }, { id: 2, name: "Yaba leaders", left: 0, total: 2 }],
};

beforeEach(() => action.mockReset());

describe("ReportsHome (Pastor, 14 December 2026)", () => {
  test("counts the day, with Not yet opening everyone still to report", () => {
    render(<ReportsHome view={VIEW} />);
    expect(screen.getByRole("link", { name: /3\s*Not yet/ })).toHaveAttribute("href", "/dashboard/community/oversight/reports/not-yet");
    expect(screen.getByText("Reported").previousSibling).toHaveTextContent("3");
  });

  test("names who has missed 3 days or more, and links to them", () => {
    render(<ReportsHome view={VIEW} />);
    expect(screen.getByRole("link", { name: /2 people\s*no report for 3 days or more/ })).toHaveAttribute("href", "/dashboard/community/oversight/reports/not-yet?missed=1");
  });

  test("lists only the groups you lead, saying only what's waiting", () => {
    render(<ReportsHome view={VIEW} />);
    expect(screen.getByRole("link", { name: /Campus fellowship\s*2 yet to report/ })).toHaveAttribute("href", "/dashboard/community/oversight/reports/group/1");
    expect(screen.getByRole("link", { name: /Yaba leaders\s*All 2 reported/ })).toBeInTheDocument();
    expect(screen.queryByText(/of 5 reported/)).not.toBeInTheDocument();
    expect(screen.queryByText(/by 9 pm/)).not.toBeInTheDocument();
  });

  test("the rings carry the day and how much of it was reported", () => {
    render(<ReportsHome view={{ ...VIEW, day: "2026-12-12" }} />);
    const days = within(screen.getByRole("navigation", { name: "Choose a day" })).getAllByRole("link");
    expect(days).toHaveLength(7);
    expect(days[4]).toHaveAttribute("aria-current", "date");
    expect(days[4]).toHaveAttribute("href", "/dashboard/community/oversight/reports?day=2026-12-12");
    expect(days[6]).toHaveAttribute("href", "/dashboard/community/oversight/reports");
    expect(days[6]).toHaveAccessibleName("Today, 60% reported");
  });
});

describe("NotYetView", () => {
  test("lists only who hasn't reported, with their group and days missed", () => {
    render(<NotYetView view={VIEW} missed={false} />);
    const rows = screen.getAllByRole("button", { name: /Ibrahim|Obi|Ajayi|Eze|Adebayo|Okafor/ });
    expect(rows.map(row => row.textContent)).toEqual(["COChinedu ObiCampus fellowship", "MIMusa IbrahimCampus fellowship · 3 days missed", "SASola AjayiThursday Bible study · 7+ days missed"]);
  });

  test("with missed, only those away 3 days or more", () => {
    render(<NotYetView view={VIEW} missed />);
    expect(screen.getByRole("heading", { name: "No report for 3 days or more" })).toBeInTheDocument();
    expect(screen.queryByText("Chinedu Obi")).not.toBeInTheDocument();
  });
});

describe("GroupReportsView", () => {
  const group = { ...VIEW, group: { id: 1, name: "Campus fellowship", leader: null, yours: true }, groups: [{ id: 9, name: "Tolu’s group", left: 1, total: 4, leader: "Tolu Adebayo" }] };

  test("not yet first, then by time, with the filter and search", async () => {
    render(<GroupReportsView view={group} />);
    const names = () => screen.getAllByRole("button").filter(button => button.querySelector("b")).map(button => button.querySelector("b")!.textContent);
    expect(names()).toEqual(["Chinedu Obi", "Musa Ibrahim", "Sola Ajayi", "Grace Eze", "Tolu Adebayo", "Kemi Okafor"]);
    expect(screen.getByRole("button", { name: "Tolu Adebayo Reported · 8:42 pm" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Reported 3" }));
    expect(names()).toEqual(["Grace Eze", "Tolu Adebayo", "Kemi Okafor"]);
    await userEvent.click(screen.getByRole("tab", { name: "All 6" }));
    await userEvent.type(screen.getByRole("searchbox", { name: "Find someone by name" }), "ok");
    expect(names()).toEqual(["Kemi Okafor"]);
    expect(screen.getByRole("link", { name: /Tolu’s group\s*Led by Tolu Adebayo\s*1 yet to report/ })).toHaveAttribute("href", "/dashboard/community/oversight/reports/group/9");
  });

  test("a person opens over the list with their day", async () => {
    action.mockResolvedValue({ ok: true, day: { name: "Tolu Adebayo", day: TODAY, reported: true, at: "2026-12-14T19:42:00Z",
      parts: [{ label: "Prayer Watch", detail: "Morning", left: false }, { label: "Meetings", detail: "Not answered yet", left: true }],
      week: ["08", "09", "10", "11", "12", "13", "14"].map(date => ({ key: `2026-12-${date}`, done: date !== "10" })) } });
    render(<GroupReportsView view={group} />);
    await userEvent.click(screen.getByRole("button", { name: /Tolu Adebayo/ }));
    expect(action).toHaveBeenCalledWith("tolu-adebayo", TODAY);
    const sheet = await screen.findByRole("dialog");
    expect(await within(sheet).findByText("Reported today at 8:42 pm")).toBeInTheDocument();
    expect(within(sheet).getByText("Not answered yet").closest("li")).toHaveAttribute("data-left");
    expect(within(sheet).getByRole("img", { name: "Reported 6 of the last 7 days" })).toBeInTheDocument();
    expect(within(sheet).getByRole("link", { name: "See their full report" })).toHaveAttribute("href", "/dashboard/church/tolu-adebayo?day=2026-12-14");
  });

  test("a failed load says so in the sheet", async () => {
    action.mockResolvedValue({ ok: false, error: "You can’t see this person’s report." });
    render(<GroupReportsView view={group} />);
    await userEvent.click(screen.getByRole("button", { name: /Musa Ibrahim/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("You can’t see this person’s report.");
  });
});
