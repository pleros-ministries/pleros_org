// @vitest-environment happy-dom
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { GroupOversightData, GroupOversightPerson } from "@/lib/db/queries/group-oversight";
import type { OversightUpdate } from "@/lib/db/queries/oversight-updates";

const nav = vi.hoisted(() => ({ pathname: "/dashboard/community/oversight" }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => nav.pathname,
}));
const actions = vi.hoisted(() => ({ setOversightUpdateDone: vi.fn() }));
vi.mock("@/app/(site)/dashboard/community/_actions/oversight-actions", () => actions);
vi.mock("@/app/(site)/dashboard/community/_actions/message-actions", () => ({ openConversation: vi.fn() }));
vi.mock("@/app/(site)/dashboard/sogp/discipleship/_actions", () => ({ answerDiscipleshipPromptAction: vi.fn(), createDiscipleshipPromptAction: vi.fn(), replyToDiscipleshipAnswerAction: vi.fn() }));
vi.mock("@/app/_actions/sogp-invitation-actions", () => ({ findGroupInvitees: vi.fn(), inviteToGroupByName: vi.fn() }));

import {
  GroupOversightBranch,
  GroupQuestionsWaiting,
  OTHER_GROUPS_PATH,
  OTHER_REPORTS_PATH,
  OVERSIGHT_PATH,
  OversightOtherGroups,
  OversightOtherReports,
  OversightReports,
  OversightStructure,
  OversightUpdates,
} from "./group-oversight-view";
import { SAMPLE_OVERSIGHT, sampleFor } from "@/app/preview/dashboard-v3/oversight-structure/sample";

/* Sample data as in the Oversight preview (fake names only). */
type Status = GroupOversightPerson["statuses"];
const ok: Status = { devotional: "reported", ministry: "reported", meetings: "reported" };
const part: Status = { devotional: "reported", ministry: "missing", meetings: "nil" };
const two: Status = { devotional: "missing", ministry: "reported", meetings: "missing" };
const none: Status = { devotional: "missing", ministry: "missing", meetings: "missing" };

type G = [number, string, string, string];
function person(userId: string, name: string, statuses: Status, groups: G[], depth: number | null, leads = 0, extra: Partial<GroupOversightPerson> = {}): GroupOversightPerson {
  const group = groups[0] ?? null;
  return { userId, name, overseerId: group?.[2] ?? null, overseerName: group?.[3] ?? null, groupId: group?.[0] ?? null, groupName: group?.[1] ?? null,
    memberships: groups.map(g => ({ groupId: g[0], groupName: g[1], overseerId: g[2], overseerName: g[3], depth })), depth, branchId: null, leadsMembers: leads,
    atRisk: false, statuses, reportedToday: statuses !== none, silentDays: 0, messageUserId: null, ...extra };
}
const campus: G = [1, "Campus fellowship", "me", "You"];
const online: G = [2, "Online SOGP members", "me", "You"];
const hallC: G = [3, "Hall C Bible study", "p1", "Tolu Adebayo"];
const evening: G = [4, "Grace's evening group", "p4", "Grace Eze"];

const PEOPLE = [
  person("p1", "Tolu Adebayo", ok, [campus], 1, 2),
  person("p2", "Efe Daniels", part, [campus, online], 1),
  person("p3", "Kunle Bello", none, [campus], 1),
  person("p4", "Grace Eze", ok, [online], 1, 2),
  person("p5", "Amaka Obi", two, [online], 1),
  person("p6", "Chidi Okafor", part, [hallC], 2, 1),
  person("p7", "Ifeoma Nwosu", none, [hallC], 2),
  person("p8", "Ruth Musa", ok, [evening], 2),
  person("p9", "Dayo Ade", part, [evening], 2),
];
const DATA: GroupOversightData = {
  role: "leader", scopeLabel: "2 groups", under: null, day: "2026-10-20", people: PEOPLE,
  groups: [{ id: 1, name: "Campus fellowship", members: 3, reportedToday: 2 }, { id: 2, name: "Online SOGP members", members: 2, reportedToday: 2 }],
  memberOf: null, branches: [], waiting: [],
  totals: { people: PEOPLE.length, reportedToday: 6, atRisk: 0, waiting: 0, silent: 1 },
};
const UNDER: GroupOversightData = { ...DATA, under: { userId: "p1", name: "Tolu Adebayo", backTo: { userId: "x9", name: "Femi Lawal" } } };
const EMPTY: GroupOversightData = { ...DATA, people: [], groups: [] };
const DAYS = ["2026-10-20", "2026-10-19", "2026-10-18", "2026-10-17", "2026-10-16"];

const UPDATES: OversightUpdate[] = [
  { key: "questions:p1", kind: "question", title: "2 questions waiting over 3 days", detail: "Tolu’s group", href: "/q", at: "2026-10-16T05:40:00Z", done: false },
  { key: "joined:9", kind: "joined", title: "Amaka joined Online SOGP members", detail: "", href: "/j", at: "2026-10-20T08:30:00Z", done: false },
  { key: "quiet:p3", kind: "silent", title: "Kunle hasn’t reported in 3 days", detail: "Campus fellowship", href: "/s", at: null, done: false },
  { key: "quiet:p2", kind: "risk", title: "Efe is falling behind in SOGP", detail: "Campus fellowship", href: "/r", at: null, done: true },
];

const markup = (container: HTMLElement) => container.innerHTML.replace(/«r[0-9a-z]+»|_r_[0-9a-z]+_|:r[0-9a-z]+:/g, "«id»");
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>(res => { resolve = res; });
  return { promise, resolve };
};
const link = (name: string | RegExp) => screen.getByRole("link", { name });

beforeEach(() => {
  nav.pathname = OVERSIGHT_PATH;
  actions.setOversightUpdateDone.mockReset();
});

describe("paths", () => {
  test("stay where callers expect them", () => {
    expect(OVERSIGHT_PATH).toBe("/dashboard/community/oversight");
    expect(OTHER_GROUPS_PATH).toBe("/dashboard/community/oversight/other-groups");
    expect(OTHER_REPORTS_PATH).toBe("/dashboard/community/oversight/reports/other-groups");
  });
});

describe("OversightStructure", () => {
  test("a leader sees the groups they lead and the groups their members lead", () => {
    const { container } = render(<OversightStructure data={DATA} updates={3} />);
    expect(screen.getByRole("heading", { level: 1, name: "Oversight" })).toBeInTheDocument();
    expect(screen.getByText("2 groups you lead · 9 people in all")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Groups you lead" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Groups your members lead" })).toBeInTheDocument();
    expect(screen.getByText("2 leaders · 2 groups")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /remind/i })).not.toBeInTheDocument();
    expect(screen.queryByText("Branch setup")).not.toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("a group you lead drops down to its members' day and its pages", async () => {
    const { container } = render(<OversightStructure data={DATA} updates={3} />);
    const button = screen.getByRole("button", { name: /Campus fellowship/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(within(button).getByText("2 of 3")).toBeInTheDocument();
    await userEvent.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(link(/Tolu Adebayo/)).toHaveAttribute("href", "/dashboard/church/p1");
    expect(within(link(/Tolu Adebayo/)).getByText("All in")).toBeInTheDocument();
    expect(within(link(/Efe Daniels/)).getByText("Ministry missing")).toBeInTheDocument();
    expect(within(link(/Efe Daniels/)).getByText("Also in Online SOGP members")).toBeInTheDocument();
    expect(within(link(/Kunle Bello/)).getByText("Not reported")).toBeInTheDocument();
    expect(link("Open the group page")).toHaveAttribute("href", "/dashboard/community/discipleship/1");
    expect(link("Groups its members lead")).toHaveAttribute("href", "/dashboard/community/oversight?group=1");
    expect(markup(container)).toMatchSnapshot();
    await userEvent.click(button);
    expect(screen.queryByText("Open the group page")).not.toBeInTheDocument();
  });

  test("names two missing parts, the first capitalised", async () => {
    render(<OversightStructure data={DATA} updates={3} />);
    await userEvent.click(screen.getByRole("button", { name: /Online SOGP members/ }));
    expect(within(link(/Amaka Obi/)).getByText("Devotion, meetings missing")).toBeInTheDocument();
  });

  test("a leader in the list drops down to their groups, each opening its own view", async () => {
    const { container } = render(<OversightStructure data={DATA} updates={3} />);
    const tolu = screen.getByRole("button", { name: /Tolu Adebayo/ });
    expect(within(tolu).getByText("Leads 1 group · 2 members")).toBeInTheDocument();
    await userEvent.click(tolu);
    expect(link(/Hall C Bible study/)).toHaveAttribute("href", "/dashboard/community/oversight?under=p1&group=3");
    expect(markup(container)).toMatchSnapshot();
  });

  test("an opened group shows its members and the groups they lead", async () => {
    const opened: GroupOversightData = { ...DATA, under: { userId: "p1", name: "Tolu Adebayo", backTo: null }, groups: [{ id: 3, name: "Hall C Bible study", members: 2, reportedToday: 1 }],
      people: [person("p6", "Chidi Okafor", part, [hallC], 1, 1), person("p7", "Ifeoma Nwosu", none, [hallC], 1), person("c1", "Sade Lawal", ok, [[10, "Chidi's cell", "p6", "Chidi Okafor"]], 2)] };
    const { container } = render(<OversightStructure data={opened} updates={0} groupId={3} />);
    expect(screen.getByRole("heading", { level: 1, name: "Hall C Bible study" })).toBeInTheDocument();
    expect(screen.getByText("Led by Tolu Adebayo · 2 members · 1 of 2 reported")).toBeInTheDocument();
    expect(link("Back to Structure")).toHaveAttribute("href", OVERSIGHT_PATH);
    expect(screen.getByRole("heading", { name: "Groups its members lead" })).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("an unknown group id falls back to Structure", () => {
    render(<OversightStructure data={DATA} updates={3} groupId={99} />);
    expect(screen.getByRole("heading", { name: "Groups you lead" })).toBeInTheDocument();
  });

  test("someone else's groups carry a trail back and no group page links", async () => {
    const { container } = render(<OversightStructure data={UNDER} updates={3} />);
    expect(screen.getByText("2 groups Tolu leads · 9 people in all")).toBeInTheDocument();
    expect(link("Back to Femi’s groups")).toHaveAttribute("href", "/dashboard/community/oversight?under=x9");
    expect(screen.getByText("Tolu’s groups")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Groups Tolu leads" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Groups Tolu’s members lead" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /Campus fellowship/ }));
    expect(screen.queryByText("Open the group page")).not.toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("the Pastor sees every other group and branch setup", () => {
    const { container } = render(<OversightStructure data={SAMPLE_OVERSIGHT} updates={0} />);
    expect(screen.getByText("The whole church · 22 people")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Across Pleros" })).toBeInTheDocument();
    expect(link(/Every other group/)).toHaveAttribute("href", OTHER_GROUPS_PATH);
    expect(screen.getByText("4 groups · 10 people")).toBeInTheDocument();
    expect(link("Branch setup")).toHaveAttribute("href", "/dashboard/community/oversight/branches");
    expect(markup(container)).toMatchSnapshot();
  });

  test("a branch pastor sees their branches' other groups, without branch setup", () => {
    render(<OversightStructure data={sampleFor("branch_pastor")} updates={0} />);
    expect(screen.getByRole("heading", { name: "Across your branches" })).toBeInTheDocument();
    expect(screen.getByText("Other groups in your branches")).toBeInTheDocument();
    expect(screen.queryByText("Branch setup")).not.toBeInTheDocument();
  });

  test("no groups at all", () => {
    const { container } = render(<OversightStructure data={EMPTY} updates={0} />);
    expect(screen.getByText("No groups yet.")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("a group with no one in it says so when opened", async () => {
    render(<OversightStructure data={{ ...DATA, groups: [...DATA.groups, { id: 7, name: "New group", members: 0, reportedToday: 0 }] }} updates={0} />);
    const button = screen.getByRole("button", { name: /New group/ });
    expect(within(button).getByText("No one yet")).toBeInTheDocument();
    await userEvent.click(button);
    expect(screen.getByText("No one in this group yet.")).toBeInTheDocument();
  });
});

describe("OversightOtherGroups", () => {
  test("every other group, each opening to its members with a reported dot", async () => {
    const { container } = render(<OversightOtherGroups data={SAMPLE_OVERSIGHT} />);
    expect(screen.getByRole("heading", { level: 1, name: "Every other group" })).toBeInTheDocument();
    expect(screen.getByText("4 groups · 10 people · by leader")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
    const ibadan = screen.getByRole("button", { name: /Ibadan youth/ });
    expect(within(ibadan).getByText("Led by Bisi · 3 members")).toBeInTheDocument();
    await userEvent.click(ibadan);
    expect(link("Yemi Alade")).toHaveAttribute("href", "/dashboard/church/o1");
    expect(screen.getAllByText("Reported").length).toBeGreaterThan(0);
    expect(screen.getByText("Not yet")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("none yet", () => {
    render(<OversightOtherGroups data={EMPTY} />);
    expect(screen.getByText("No other groups yet. Groups appear here once their leaders invite people.")).toBeInTheDocument();
  });
});

describe("OversightReports", () => {
  test("members in one list, the ones still to report first", () => {
    nav.pathname = `${OVERSIGHT_PATH}/reports`;
    const { container } = render(<OversightReports data={DATA} updates={3} days={DAYS} today={DAYS[0]!} />);
    const names = within(screen.getAllByRole("list").at(-1)!).getAllByRole("listitem").map(item => item.querySelector("[class*=rowTitle]")?.textContent);
    expect(names).toEqual(["Kunle Bello", "Amaka Obi", "Efe Daniels", "Grace Eze", "Tolu Adebayo"]);
    expect(screen.getByText("Need a report").nextElementSibling).toHaveTextContent("1");
    expect(screen.getByText("Reported").nextElementSibling).toHaveTextContent("4/5");
    expect(screen.getByRole("heading", { name: "Your members" })).toBeInTheDocument();
    expect(link("Open Tolu Adebayo’s groups")).toHaveAttribute("href", "/dashboard/community/oversight/reports?under=p1");
    expect(link(/Kunle Bello/)).toHaveAttribute("href", "/dashboard/church/p3?day=2026-10-20");
    expect(screen.queryByRole("button", { name: /remind/i })).not.toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("day chips: today, yesterday, then weekday and date; the day on show is current", () => {
    render(<OversightReports data={{ ...DATA, day: "2026-10-18" }} updates={3} days={DAYS} today={DAYS[0]!} />);
    const chips = within(screen.getByLabelText("Report day")).getAllByRole("link");
    expect(chips.map(chip => chip.textContent)).toEqual(["Today", "Yesterday", "Sun 18", "Sat 17", "Fri 16"]);
    expect(chips[0]).toHaveAttribute("href", "/dashboard/community/oversight/reports");
    expect(chips[2]).toHaveAttribute("href", "/dashboard/community/oversight/reports?day=2026-10-18");
    expect(chips[2]).toHaveAttribute("aria-current", "date");
    expect(chips[0]).not.toHaveAttribute("aria-current");
    expect(link("Open Tolu Adebayo’s groups")).toHaveAttribute("href", "/dashboard/community/oversight/reports?under=p1&day=2026-10-18");
  });

  test("someone else's members, with their day kept in the trail", () => {
    const { container } = render(<OversightReports data={{ ...UNDER, day: "2026-10-19" }} updates={3} days={DAYS} today={DAYS[0]!} />);
    expect(screen.getByRole("heading", { name: "Tolu’s members" })).toBeInTheDocument();
    expect(screen.getByText("Groups")).toBeInTheDocument();
    expect(link("Back to Femi’s groups")).toHaveAttribute("href", "/dashboard/community/oversight/reports?under=x9&day=2026-10-19");
    expect(within(screen.getByLabelText("Report day")).getByText("Yesterday")).toHaveAttribute("href", "/dashboard/community/oversight/reports?under=p1&day=2026-10-19");
    expect(markup(container)).toMatchSnapshot();
  });

  test("the Pastor sees the other groups' rate", () => {
    const { container } = render(<OversightReports data={SAMPLE_OVERSIGHT} updates={3} days={DAYS} today={DAYS[1]!} />);
    const row = link(/Every other group/);
    expect(row).toHaveAttribute("href", `${OTHER_REPORTS_PATH}?day=2026-10-21`);
    expect(within(row).getByText("8 of 10")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("no one yet, in your groups or theirs", () => {
    const { container, unmount } = render(<OversightReports data={EMPTY} updates={0} days={DAYS} today={DAYS[0]!} />);
    expect(screen.getByText("No one in your groups yet. Invite people from your group’s page.")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
    unmount();
    render(<OversightReports data={{ ...EMPTY, under: UNDER.under }} updates={0} days={DAYS} today={DAYS[0]!} />);
    expect(screen.getByText("No one in Tolu’s groups yet. Invite people from their group’s page.")).toBeInTheDocument();
  });
});

describe("OversightOtherReports", () => {
  test("every other group's reports, groups opening to their members' day", async () => {
    nav.pathname = OTHER_REPORTS_PATH;
    const { container } = render(<OversightOtherReports data={SAMPLE_OVERSIGHT} days={DAYS} today={DAYS[0]!} />);
    expect(screen.getByText("8 of 10 people reported · by leader")).toBeInTheDocument();
    expect(within(screen.getByLabelText("Report day")).getByText("Today")).toHaveAttribute("href", OTHER_REPORTS_PATH);
    await userEvent.click(screen.getByRole("button", { name: /Abuja campus fellowship/ }));
    expect(link(/Mercy Idowu/)).toHaveAttribute("href", "/dashboard/church/o7?day=2026-10-21");
    expect(within(link(/Mercy Idowu/)).getByText("Not reported")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("none yet", () => {
    render(<OversightOtherReports data={EMPTY} days={DAYS} today={DAYS[0]!} />);
    expect(screen.getByText("No other groups yet. Groups appear here once their leaders invite people.")).toBeInTheDocument();
  });
});

describe("OversightUpdates", () => {
  test("to do first, oldest first, each opening its page", async () => {
    nav.pathname = `${OVERSIGHT_PATH}/updates`;
    const { container } = render(<OversightUpdates data={DATA} updates={UPDATES} />);
    expect(screen.getByRole("tab", { name: "To do · 3" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Tolu’s group · Fri 6:40 am")).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Open" })[0]).toHaveAttribute("href", "/q");
    expect(screen.getByText("Only the people you lead. Tap Done when you’ve dealt with one.")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
    await userEvent.click(screen.getByRole("tab", { name: "Done · 1" }));
    expect(screen.getByRole("tab", { name: "Done · 1" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Efe is falling behind in SOGP")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Not done" })).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("Done moves one across at once and saves", async () => {
    const save = deferred<{ ok: true }>();
    actions.setOversightUpdateDone.mockReturnValue(save.promise);
    render(<OversightUpdates data={DATA} updates={UPDATES} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark done: Kunle hasn’t reported in 3 days" }));
    expect(await screen.findByRole("tab", { name: "To do · 2" })).toBeInTheDocument();
    expect(screen.queryByText("Kunle hasn’t reported in 3 days")).not.toBeInTheDocument();
    expect(actions.setOversightUpdateDone).toHaveBeenCalledWith("quiet:p3", true);
    await act(async () => save.resolve({ ok: true }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("Not done moves one back", async () => {
    actions.setOversightUpdateDone.mockResolvedValue({ ok: true });
    render(<OversightUpdates data={DATA} updates={UPDATES} />);
    await userEvent.click(screen.getByRole("tab", { name: "Done · 1" }));
    await userEvent.click(screen.getByRole("button", { name: "Not done" }));
    expect(actions.setOversightUpdateDone).toHaveBeenCalledWith("quiet:p2", false);
  });

  test("a failed save rolls back with its message", async () => {
    actions.setOversightUpdateDone.mockResolvedValue({ ok: false, error: "Sign in to update Oversight." });
    render(<OversightUpdates data={DATA} updates={UPDATES} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark done: Kunle hasn’t reported in 3 days" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Sign in to update Oversight.");
    // The rollback can render a moment after the message on CI's slower runner.
    expect(await screen.findByRole("tab", { name: "To do · 3" })).toBeInTheDocument();
    expect(await screen.findByText("Kunle hasn’t reported in 3 days")).toBeInTheDocument();
  });

  test("a save that throws rolls back with a plain message", async () => {
    actions.setOversightUpdateDone.mockRejectedValue(new Error("offline"));
    render(<OversightUpdates data={DATA} updates={UPDATES} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark done: Kunle hasn’t reported in 3 days" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that. Try again.");
    expect(await screen.findByText("Kunle hasn’t reported in 3 days")).toBeInTheDocument();
  });

  test("empty lists", async () => {
    const { container } = render(<OversightUpdates data={DATA} updates={[]} />);
    expect(screen.getByText("You’re all caught up.")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
    await userEvent.click(screen.getByRole("tab", { name: "Done · 0" }));
    expect(screen.getByText("Nothing ticked off yet.")).toBeInTheDocument();
  });
});

describe("GroupOversightBranch", () => {
  const branchData: GroupOversightData = {
    ...DATA, branches: [{ id: 5, name: "Ibadan", pastors: ["Bisi Ogun"], people: 3, reportedToday: 1, learners: 2 }, { id: 6, name: "Lekki", pastors: [], people: 0, reportedToday: 0, learners: 0 }],
    people: [
      person("b1", "Yemi Alade", ok, [campus], 1, 0, { branchId: 5, reportedToday: true }),
      person("b2", "Tunde Bakare", none, [campus], 1, 1, { branchId: 5, reportedToday: false, silentDays: 2 }),
      person("b3", "Kemi Oni", none, [campus], 1, 0, { branchId: 5, reportedToday: false, silentDays: 5 }),
    ],
  };
  test("everyone in the branch, the quiet ones first", () => {
    const { container } = render(<GroupOversightBranch data={branchData} branchId={5} />);
    expect(screen.getByRole("heading", { level: 1, name: "Ibadan branch" })).toBeInTheDocument();
    expect(screen.getByText("Bisi Ogun · 3 people · 2 in SOGP")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map(item => item.querySelector("[class*=rowTitle]")?.textContent)).toEqual(["Kemi Oni", "Tunde Bakare", "Yemi Alade"]);
    expect(link("Open Tunde Bakare’s groups")).toHaveAttribute("href", "/dashboard/community/oversight/reports?under=b2&day=2026-10-20");
    expect(markup(container)).toMatchSnapshot();
  });
  test("an empty branch", () => {
    render(<GroupOversightBranch data={branchData} branchId={6} />);
    expect(screen.getByText("No branch pastor · 0 people · 0 in SOGP")).toBeInTheDocument();
    expect(screen.getByText("No one in this branch is in a group yet.")).toBeInTheDocument();
  });
});

describe("GroupQuestionsWaiting", () => {
  test("names and counts only, with a message button", () => {
    const { container } = render(<GroupQuestionsWaiting data={{ ...DATA, waiting: [
      { userId: "w1", name: "Grace Eze", waiting: 2, oldestDays: 5, messageUserId: "w1" },
      { userId: "w2", name: "Tolu Adebayo", waiting: 1, oldestDays: 4, messageUserId: null },
    ] }} />);
    expect(screen.getByText("2 questions · oldest 5 days")).toBeInTheDocument();
    expect(screen.getByText("1 question · oldest 4 days")).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Message" })).toHaveLength(1);
    expect(screen.getByText("You see how long questions wait, never the questions.")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });
  test("none waiting", () => {
    render(<GroupQuestionsWaiting data={DATA} />);
    expect(screen.getByText("Every question has been answered within 3 days.")).toBeInTheDocument();
  });
});
