// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { OversightReportsView } from "@/lib/db/queries/oversight-reports";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard/community/oversight/reports", useRouter: () => ({ prefetch: vi.fn(), push: vi.fn(), refresh: vi.fn() }) }));
const { action, markSeen } = vi.hoisted(() => ({ action: vi.fn(), markSeen: vi.fn() }));
vi.mock("@/app/(site)/dashboard/community/_actions/oversight-actions", () => ({ getOversightPersonDayAction: action, markReportSeenAction: markSeen }));

import { GroupReportsView, ReportsHome } from "./views";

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

beforeEach(() => { action.mockReset(); markSeen.mockReset(); });

describe("ReportsHome (Pastor, 14 December 2026)", () => {
  test("has no counts strip or days-missed line (user, 16 December 2026)", () => {
    render(<ReportsHome view={VIEW} />);
    expect(screen.queryByText("Not yet")).not.toBeInTheDocument();
    expect(screen.queryByText("People")).not.toBeInTheDocument();
    expect(screen.queryByText(/days or more/)).not.toBeInTheDocument();
  });

  test("lists only the groups you lead, saying only what's waiting", () => {
    render(<ReportsHome view={VIEW} />);
    expect(screen.getByRole("link", { name: /Campus fellowship\s*3\/5 reported/ })).toHaveAttribute("href", "/dashboard/community/oversight/reports/group/1");
    expect(screen.getByRole("link", { name: /Yaba leaders\s*2\/2 reported/ })).toBeInTheDocument();
    expect(screen.queryByText(/of 5 reported/)).not.toBeInTheDocument();
    expect(screen.queryByText(/by 9 pm/)).not.toBeInTheDocument();
  });

  test("only branch pastors get a row for other groups, never the Pastor (26 December 2026)", () => {
    const { rerender } = render(<ReportsHome view={{ ...VIEW, role: "pastor", others: 12 }} />);
    expect(screen.queryByText(/other group/i)).not.toBeInTheDocument();
    rerender(<ReportsHome view={{ ...VIEW, role: "branch_pastor", others: 12 }} />);
    expect(screen.getByRole("link", { name: /Other groups in your branches\s*12 people/ })).toBeInTheDocument();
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

  test("meetings held: a day or the week, by type or by leader, never who attended (user, 30 December 2026)", async () => {
    const meeting = (id: number, day: string, kind: string, leader: string) => ({ id, day, kind, prayer: kind === "Prayer meeting", leaderId: leader, leader, group: null, time: "6 pm to 7 pm", length: "1 hr", venue: "Church hall", taught: null, workers: 4, members: 14 });
    render(<ReportsHome view={{ ...VIEW, meetings: [meeting(1, TODAY, "Prayer meeting", "Grace Eze"), meeting(2, "2026-12-12", "Teaching meeting", "Grace Eze"), meeting(3, "2026-12-01", "Teaching meeting", "Musa Ibrahim")] }} />);
    expect(within(screen.getByRole("region", { name: "Prayer meeting" })).getByRole("button")).toHaveTextContent("Grace Eze6 pm to 7 pm18present");
    expect(screen.queryByRole("region", { name: "Teaching meeting" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Last 7 days" }));
    await userEvent.click(screen.getByRole("tab", { name: "Leader" }));
    const rows = within(screen.getByRole("region", { name: "Grace Eze" })).getAllByRole("button");
    expect(rows.map(row => row.textContent)).toEqual(["Prayer meetingToday · 6 pm to 7 pm18present", "Teaching meetingSat 12 Dec · 6 pm to 7 pm18present"]);
    expect(screen.queryByText("Musa Ibrahim")).not.toBeInTheDocument();
    expect(screen.queryByText(/attended/)).not.toBeInTheDocument();
    await userEvent.click(rows[1]!);
    expect(screen.getByRole("dialog", { name: "Teaching meeting" })).toHaveTextContent("Led by Grace Eze · Sat 12 Dec");
  });

  test("a day with no meetings says so and offers no tabs", () => {
    render(<ReportsHome view={{ ...VIEW, day: "2026-12-12", meetings: [] }} />);
    expect(screen.getByRole("button", { name: "Sat 12 Dec" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("No meetings reported for this day yet.")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: "Leader" })).not.toBeInTheDocument();
  });
});

describe("GroupReportsView", () => {
  const group = { ...VIEW, group: { id: 1, name: "Campus fellowship", leader: null, yours: true }, groups: [{ id: 9, name: "Tolu’s group", left: 1, total: 4, leader: "Tolu Adebayo" }] };

  test("not yet first, then by time, with the filter and search", async () => {
    render(<GroupReportsView view={group} />);
    const names = () => screen.getAllByRole("button").filter(button => button.querySelector("b")).map(button => button.querySelector("b")!.textContent);
    expect(names()).toEqual(["Chinedu Obi", "Musa Ibrahim", "Sola Ajayi", "Grace Eze", "Tolu Adebayo", "Kemi Okafor"]);
    expect(screen.getByRole("button", { name: "Tolu Adebayo Reported · 8:42 pm New" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "Reported 3" }));
    expect(names()).toEqual(["Grace Eze", "Tolu Adebayo", "Kemi Okafor"]);
    await userEvent.click(screen.getByRole("tab", { name: "All 6" }));
    await userEvent.type(screen.getByRole("searchbox", { name: "Find someone by name" }), "ok");
    expect(names()).toEqual(["Kemi Okafor"]);
    expect(screen.getByRole("link", { name: /Tolu’s group\s*Led by Tolu Adebayo\s*3\/4 reported/ })).toHaveAttribute("href", "/dashboard/community/oversight/reports/group/9");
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

  const submitted = (name: string) => ({ ok: true, day: { name, day: TODAY, reported: true, at: "2026-12-14T19:42:00Z", parts: [], week: [], seen: false } });
  test("marks a report as seen, then leads on to the next one", async () => {
    action.mockImplementation(async (id: string) => submitted(id));
    markSeen.mockResolvedValue({ ok: true });
    render(<GroupReportsView view={group} />);
    await userEvent.click(screen.getByRole("button", { name: /Grace Eze/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Mark as seen" }));
    expect(markSeen).toHaveBeenCalledWith("grace-eze", TODAY);
    expect(within(screen.getByRole("dialog")).getByText("Seen by you")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Next: Tolu Adebayo" }));
    expect(screen.getByRole("dialog", { name: "Tolu Adebayo" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Mark as seen" })).toBeInTheDocument();
  });

  test("a mark that can’t be saved is taken back with a message", async () => {
    action.mockResolvedValue(submitted("Grace Eze"));
    markSeen.mockResolvedValue({ ok: false, error: "They haven’t submitted this report yet." });
    render(<GroupReportsView view={group} />);
    await userEvent.click(screen.getByRole("button", { name: /Grace Eze/ }));
    await userEvent.click(await screen.findByRole("button", { name: "Mark as seen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("They haven’t submitted this report yet.");
    expect(screen.getByRole("button", { name: "Mark as seen" })).toBeInTheDocument();
  });

  test("a report not submitted can’t be marked as seen", async () => {
    action.mockResolvedValue({ ok: true, day: { ...submitted("Musa Ibrahim").day, reported: false, at: null } });
    render(<GroupReportsView view={group} />);
    await userEvent.click(screen.getByRole("button", { name: /Musa Ibrahim/ }));
    await screen.findByText("Not reported today");
    expect(screen.queryByRole("button", { name: "Mark as seen" })).not.toBeInTheDocument();
  });

  test("a failed load says so in the sheet", async () => {
    action.mockResolvedValue({ ok: false, error: "You can’t see this person’s report." });
    render(<GroupReportsView view={group} />);
    await userEvent.click(screen.getByRole("button", { name: /Musa Ibrahim/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("You can’t see this person’s report.");
  });
});
