// @vitest-environment happy-dom
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { OpenFlag } from "@/lib/db/queries/community-posts";
import type { LeaderReport } from "@/lib/db/queries/community-reports";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";
import type { StaffOutreachContact } from "@/lib/db/queries/outreach-contacts";

const { refresh, push, actions, browserProps } = vi.hoisted(() => ({
  refresh: vi.fn(),
  push: vi.fn(),
  actions: { nudgeAtRiskMembers: vi.fn(), resolveUnitFlag: vi.fn() },
  browserProps: { current: null as Record<string, unknown> | null },
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push }) }));
vi.mock("@/app/(site)/dashboard/community/_actions/leader-actions", () => actions);
// The contact browser has its own actions and tests; stand it in with its props.
vi.mock("./report/outreach-contact-browser", () => ({
  OutreachContactBrowser: (props: Record<string, unknown>) => {
    browserProps.current = props;
    return <div data-testid="outreach-browser">{String(props.emptyText)}</div>;
  },
}));

import { LeaderReportView, type LeaderMinistryDay } from "./leader-report";

const REPORT: LeaderReport = {
  unitId: 4,
  unitName: "Lekki group",
  memberCount: 12,
  preparationDaysTotal: 30,
  preparationBuckets: { none: 3, some: 5, done: 4 },
  morningPrayerActive: 7,
  atRisk: [
    { enrollmentId: 1, firstName: "Tobi" },
    { enrollmentId: 2, firstName: "Kemi" },
  ],
  recentJoiners: [
    { firstName: "Ife", joinedMonth: "Nov 2026" },
    { firstName: "Bola", joinedMonth: "Oct 2026" },
  ],
};

const numbers = {
  reachedOnline: 3,
  reachedOffline: 4,
  attendance: 5,
  saved: 2,
  notSaved: 1,
  filled: 0,
  healed: 0,
  followUps: 1,
};

const activity = (id: number, note: string | null): MemberActivity => ({
  ...numbers,
  id,
  activityDate: "2026-12-10",
  kind: "outreach",
  title: null,
  mode: "offline",
  platform: null,
  location: "Ajah market",
  note,
  peopleCount: 2,
});

const MINISTRY: LeaderMinistryDay = {
  today: "2026-12-14",
  dateKey: "2026-12-10",
  memberCount: 12,
  rows: [
    { userId: "u1", name: "Tobi Ade", activities: [activity(1, "Met two traders")], totals: numbers },
    { userId: "u2", name: "Kemi Lawal", activities: [activity(2, null)], totals: { ...numbers, saved: 6 } },
  ],
};

const FLAGS: OpenFlag[] = [
  {
    id: 31,
    targetType: "post",
    targetId: 9,
    reason: "Spam or advertising",
    reporterName: "Ife Ola",
    createdAt: "2026-12-12T09:00:00.000Z",
    preview: "Buy my shoes",
    authorId: "u9",
    authorName: "Sam Eze",
  },
  {
    id: 32,
    targetType: "comment",
    targetId: 10,
    reason: "Something else",
    reporterName: "Bola Ade",
    createdAt: "2026-12-12T10:00:00.000Z",
    preview: null,
    authorId: null,
    authorName: null,
  },
];

const OUTREACH = [] as StaffOutreachContact[];
const VIEWER = { userId: "pastor-1", isAdmin: false };
const UNITS = [
  { id: 4, name: "Lekki group" },
  { id: 5, name: "Ikeja group" },
];

function normalise(html: string) {
  return html.replace(/_r_[0-9a-z]+_/g, "_r_ID_").replace(/:r[0-9a-z]+:/g, ":rID:");
}

function renderView(
  props: Partial<Parameters<typeof LeaderReportView>[0]> = {},
) {
  return render(
    <LeaderReportView
      report={REPORT}
      flags={FLAGS}
      ministry={null}
      outreach={null}
      unitOptions={[UNITS[0]]}
      today="2026-12-14"
      viewer={VIEWER}
      {...props}
    />,
  );
}

function deferred<T = unknown>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

beforeEach(() => {
  refresh.mockReset();
  push.mockReset();
  actions.nudgeAtRiskMembers.mockReset();
  actions.resolveUnitFlag.mockReset();
  browserProps.current = null;
});

describe("LeaderReportView: a member leader", () => {
  test("sees the counts, reports, at-risk and joiners, but no ministry or people met", () => {
    const { container } = renderView();
    expect(screen.getByRole("heading", { level: 1, name: "Lekki group" })).toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Group" })).not.toBeInTheDocument();
    expect(screen.getByText("Prep started").nextSibling).toHaveTextContent("9/12");
    expect(screen.getByText("Prep complete").nextSibling).toHaveTextContent("4");
    expect(screen.getByText("Prayer active").nextSibling).toHaveTextContent("7");
    expect(screen.queryByText(/Ministry reports/)).not.toBeInTheDocument();
    expect(screen.queryByText("People met in ministry")).not.toBeInTheDocument();
    expect(screen.getByText("Ife · joined Nov 2026")).toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("empty states read as one plain line each", () => {
    const { container } = renderView({
      flags: [],
      report: { ...REPORT, atRisk: [], recentJoiners: [] },
    });
    expect(screen.getByText("Reported in your group (0)")).toBeInTheDocument();
    expect(screen.getByText("Nothing has been reported. Reports from members appear here.")).toBeInTheDocument();
    expect(screen.getByText("At risk (0)")).toBeInTheDocument();
    expect(screen.getByText("Everyone has started preparation or Prayer Watch.")).toBeInTheDocument();
    expect(screen.getByText("No members yet.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nudge at-risk members" })).not.toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("at-risk members are named by first name only", () => {
    renderView();
    expect(screen.getByText("Tobi, Kemi")).toBeInTheDocument();
  });
});

describe("LeaderReportView: a pastor", () => {
  test("sees the day's ministry reports, people met and a group switcher", () => {
    const { container } = renderView({
      ministry: MINISTRY,
      outreach: OUTREACH,
      unitOptions: UNITS,
    });
    expect(screen.getByRole("heading", { name: "Ministry reports · Thu 10 Dec" })).toBeInTheDocument();
    expect(screen.getByText(/2 of 12 members sent a/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous day" })).toHaveAttribute(
      "href",
      "/dashboard/community/leader?unitId=4&date=2026-12-09",
    );
    expect(screen.getByRole("link", { name: "Next day" })).toHaveAttribute(
      "href",
      "/dashboard/community/leader?unitId=4&date=2026-12-11",
    );
    const tobi = screen.getByText("Tobi Ade").closest("tr")!;
    expect(
      within(tobi).getAllByRole("cell").map((cell) => cell.textContent),
    ).toEqual(["Tobi Ade", "1", "12", "5", "2", "1", ""]);
    expect(browserProps.current).toMatchObject({
      contacts: OUTREACH,
      today: "2026-12-14",
      viewer: VIEWER,
      staff: true,
      defaultStatus: "pending",
      emptyText: "No one has been recorded yet.",
    });
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("today has no Next day link", () => {
    renderView({ ministry: { ...MINISTRY, dateKey: "2026-12-14" } });
    expect(screen.getByRole("link", { name: "Previous day" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Next day" })).not.toBeInTheDocument();
  });

  test("a day nobody reported has no table", () => {
    renderView({ ministry: { ...MINISTRY, rows: [] } });
    expect(screen.getByText(/0 of 12 members sent a/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  test("a row opens to its activities and notes, one member at a time", async () => {
    const { container } = renderView({ ministry: MINISTRY });
    expect(screen.queryByText("Met two traders")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show activities for Tobi Ade" }));
    const hide = screen.getByRole("button", { name: "Hide activities for Tobi Ade" });
    expect(hide).toHaveAttribute("aria-expanded", "true");
    expect(hide).toHaveAttribute("aria-controls", "leader-ministry-u1");
    expect(container.querySelector("#leader-ministry-u1")).toHaveTextContent("Met two traders");
    expect(normalise(container.innerHTML)).toMatchSnapshot();

    await userEvent.click(screen.getByRole("button", { name: "Show activities for Kemi Lawal" }));
    expect(container.querySelector("#leader-ministry-u1")).toBeNull();
    expect(container.querySelector("#leader-ministry-u2")).not.toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Hide activities for Kemi Lawal" }));
    expect(container.querySelector("#leader-ministry-u2")).toBeNull();
  });

  test("choosing another group opens its report", () => {
    renderView({ unitOptions: UNITS });
    const select = screen.getByRole("combobox", { name: "Group" });
    expect(select).toHaveValue("4");
    fireEvent.change(select, { target: { value: "5" } });
    expect(push).toHaveBeenCalledWith("/dashboard/community/leader?unitId=5");
  });
});

describe("LeaderReportView: reports in the group", () => {
  test("each report shows what, who wrote it, who reported it and why", () => {
    renderView();
    expect(screen.getByText("Reported in your group (2)")).toBeInTheDocument();
    expect(screen.getByText(/Post by Sam Eze · reported\s+by Ife Ola/)).toBeInTheDocument();
    expect(screen.getByText(/^Comment · reported\s+by Bola Ade$/)).toBeInTheDocument();
    expect(screen.getByText("“Buy my shoes”")).toBeInTheDocument();
    expect(screen.getByText("Reason: Something else")).toBeInTheDocument();
  });

  test("Hide content hides it, says so and refreshes; buttons are off while it saves", async () => {
    const save = deferred();
    actions.resolveUnitFlag.mockReturnValue(save.promise);
    renderView();
    await userEvent.click(screen.getAllByRole("button", { name: "Hide content" })[0]);
    expect(actions.resolveUnitFlag).toHaveBeenCalledWith({ flagId: 31, action: "hide" });
    for (const button of screen.getAllByRole("button", { name: /Hide content|Dismiss/ })) {
      expect(button).toBeDisabled();
    }
    // The nudge shares the same pending state.
    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    await act(async () => save.resolve(undefined));
    expect(screen.getByRole("status")).toHaveTextContent("Content hidden.");
    expect(refresh).toHaveBeenCalled();
  });

  test("Dismiss says the report was dismissed", async () => {
    actions.resolveUnitFlag.mockResolvedValue(undefined);
    renderView();
    await userEvent.click(screen.getAllByRole("button", { name: "Dismiss" })[1]);
    expect(actions.resolveUnitFlag).toHaveBeenCalledWith({ flagId: 32, action: "dismiss" });
    expect(await screen.findByRole("status")).toHaveTextContent("Report dismissed.");
  });

  test("a failed update says to try again and doesn't refresh", async () => {
    actions.resolveUnitFlag.mockRejectedValue(new Error("nope"));
    renderView();
    await userEvent.click(screen.getAllByRole("button", { name: "Dismiss" })[0]);
    expect(await screen.findByRole("status")).toHaveTextContent("Could not update that report. Try again.");
    expect(refresh).not.toHaveBeenCalled();
  });
});

describe("LeaderReportView: nudging at-risk members", () => {
  test("starts with a kind message and sends it to the group", async () => {
    const save = deferred();
    actions.nudgeAtRiskMembers.mockReturnValue(save.promise);
    renderView();
    const box = screen.getByRole("textbox", { name: "Message to the members at risk" });
    expect(box).toHaveValue(
      "Checking in — is everything okay? We'd love to see you in the community.",
    );
    await userEvent.clear(box);
    await userEvent.type(box, "Missing you");
    await userEvent.click(screen.getByRole("button", { name: "Nudge at-risk members" }));
    expect(actions.nudgeAtRiskMembers).toHaveBeenCalledWith({ unitId: 4, message: "Missing you" });
    expect(screen.getByRole("button", { name: "Sending…" })).toBeDisabled();
    await act(async () => save.resolve(undefined));
    expect(screen.getByText("Nudge sent.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nudge at-risk members" })).toBeEnabled();
  });

  test("a blank message can't be sent", async () => {
    renderView();
    const box = screen.getByRole("textbox", { name: "Message to the members at risk" });
    await userEvent.clear(box);
    await userEvent.type(box, "   ");
    expect(screen.getByRole("button", { name: "Nudge at-risk members" })).toBeDisabled();
  });

  test("a failed nudge shows the reason, or a plain fallback", async () => {
    actions.nudgeAtRiskMembers.mockRejectedValueOnce(new Error("Too many nudges today."));
    renderView();
    await userEvent.click(screen.getByRole("button", { name: "Nudge at-risk members" }));
    expect(await screen.findByText("Too many nudges today.")).toBeInTheDocument();

    actions.nudgeAtRiskMembers.mockRejectedValueOnce("boom");
    await userEvent.click(screen.getByRole("button", { name: "Nudge at-risk members" }));
    expect(await screen.findByText("Could not send.")).toBeInTheDocument();
  });
});
