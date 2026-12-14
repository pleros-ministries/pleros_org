// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { DiscipleshipDashboardData } from "@/lib/db/queries/sogp-discipleship";
import { discipleshipPreviewData } from "@/lib/sogp/preview-fixtures";

const { actions, ministryAction } = vi.hoisted(() => {
  const names = [
    "getDiscipleParticipationAction",
    "createDiscipleshipGroupAction",
    "renameDiscipleshipGroupAction",
    "closeDiscipleshipGroupAction",
    "joinDiscipleshipGroupAction",
    "leaveDiscipleshipGroupAction",
    "removeDiscipleAction",
    "setDiscipleSharesPhoneAction",
    "setLeaderSharesPhoneAction",
    "regenerateInviteLinkAction",
    "createDiscipleshipPromptAction",
    "answerDiscipleshipPromptAction",
    "replyToDiscipleshipAnswerAction",
    "sendNudgeAction",
    "logContactAction",
    "logWhatsAppContactAction",
    "createPrayerRequestAction",
    "markPrayedAction",
    "markAnsweredAction",
    "deletePrayerRequestAction",
    "getEpisodeQuestionRouteAction",
    "askEpisodeQuestionAction",
    "replyToEpisodeQuestionAction",
    "markEpisodeQuestionsReadAction",
  ] as const;
  const actions = Object.fromEntries(names.map((name) => [name, vi.fn()])) as Record<
    (typeof names)[number],
    ReturnType<typeof vi.fn>
  >;
  return { actions, ministryAction: vi.fn() };
});

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }),
}));
vi.mock("@/app/(site)/dashboard/sogp/discipleship/_actions", () => actions);
vi.mock("@/app/(site)/dashboard/community/_actions/report-actions", () => ({
  getDiscipleMinistryAction: (...args: unknown[]) => ministryAction(...args),
}));

import { DiscipleshipPage } from "./discipleship-page";

const RANGE = { start: "2026-09-20", end: "2026-09-24" };
const base: DiscipleshipDashboardData = { ...discipleshipPreviewData, participationRange: RANGE };

const leaderOnly: DiscipleshipDashboardData = { ...base, myDiscipler: null };
const memberFirst: DiscipleshipDashboardData = {
  ...base,
  ledGroups: base.ledGroups.map((group) => ({ ...group, discipleCount: 0 })),
};
const paused: DiscipleshipDashboardData = {
  ...base,
  createGroupBlock: "A group is paused.",
  ledGroups: base.ledGroups.map((group) =>
    group.id === base.selectedGroup.id ? { ...group, status: "archived" } : group,
  ),
  selectedGroup: { ...base.selectedGroup, status: "archived" },
};
const emptyGroup: DiscipleshipDashboardData = {
  ...base,
  myDiscipler: null,
  selectedGroup: { ...base.selectedGroup, disciples: [] },
};

const DAYS = [
  // Grace: everything done.
  { membershipId: 1, prayerWatch: true, listened: true, quizAttempted: true, writtenSubmitted: true, reviewAttended: true },
  // Samuel: nothing done, so the row is highlighted.
  { membershipId: 2, prayerWatch: false, listened: false, quizAttempted: false, writtenSubmitted: false, reviewAttended: false },
  // Blessing: no teaching released that day.
  { membershipId: 3, prayerWatch: true, listened: null, quizAttempted: false, writtenSubmitted: false, reviewAttended: true },
];
const MINISTRY = [{ membershipId: 1, reachedOnline: 3, reachedOffline: 2, attendance: 1, saved: 2 }];

function renderPage(
  data: DiscipleshipDashboardData,
  props: { preview?: boolean } = {},
) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <DiscipleshipPage data={data} preview={props.preview} />
    </QueryClientProvider>,
  );
}

function markup(container: HTMLElement) {
  return container.innerHTML.replace(/_r_[a-z0-9]+_|«r[a-z0-9]+»|:r[a-z0-9]+:/g, "<id>");
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

const confirm = vi.fn();

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-09-24T12:00:00.000Z"));
  for (const fn of Object.values(actions)) fn.mockReset();
  ministryAction.mockReset();
  actions.getDiscipleParticipationAction.mockResolvedValue(DAYS);
  ministryAction.mockResolvedValue(MINISTRY);
  confirm.mockReset();
  window.confirm = confirm;
});

afterEach(() => {
  vi.useRealTimers();
});

async function loaded() {
  await screen.findAllByText("Yes");
}

describe("DiscipleshipPage: the two views", () => {
  test("starts on the people you disciple, with the led group count", async () => {
    const { container } = renderPage(base);
    await loaded();
    const leading = screen.getByRole("tab", { name: /People you disciple/ });
    expect(leading).toHaveAttribute("aria-selected", "true");
    expect(leading).toHaveTextContent("2");
    expect(screen.getByRole("tab", { name: /Your own discipler/ })).toHaveAttribute("aria-selected", "false");
    expect(screen.getByText(/not the group tracking your own learning/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1, name: "SOGP discipleship" })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: "SOGP dashboard navigation" })).not.toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("the member tab carries the count of check-ins waiting", () => {
    renderPage(base);
    const member = screen.getByRole("tab", { name: /Your own discipler/ });
    expect(member).toHaveTextContent("1 check-in waiting");
  });

  test("someone with a discipler and no disciples starts on their own group", () => {
    const { container } = renderPage(memberFirst);
    expect(screen.getByRole("tab", { name: /Your own discipler/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("This is the group you belong to as a learner. Your discipler sees your progress here.")).toBeInTheDocument();
    expect(screen.getByRole("tabpanel")).toHaveAttribute("aria-labelledby", "discipleship-tab-member");
    expect(markup(container)).toMatchSnapshot();
  });

  test("tabs switch by click and by keyboard, moving focus", async () => {
    renderPage(base);
    const user = userEvent.setup();
    await user.click(screen.getByRole("tab", { name: /Your own discipler/ }));
    expect(screen.getByText("Your discipler: Kemi")).toBeInTheDocument();

    const member = screen.getByRole("tab", { name: /Your own discipler/ });
    fireEvent.keyDown(member, { key: "ArrowLeft" });
    expect(screen.getByRole("tab", { name: /People you disciple/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /People you disciple/ })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole("tab", { name: /People you disciple/ }), { key: "End" });
    expect(screen.getByRole("tab", { name: /Your own discipler/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Your own discipler/ })).toHaveFocus();

    fireEvent.keyDown(screen.getByRole("tab", { name: /Your own discipler/ }), { key: "Home" });
    expect(screen.getByRole("tab", { name: /People you disciple/ })).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(screen.getByRole("tab", { name: /People you disciple/ }), { key: "ArrowRight" });
    expect(screen.getByRole("tab", { name: /Your own discipler/ })).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(screen.getByRole("tab", { name: /Your own discipler/ }), { key: "a" });
    expect(screen.getByRole("tab", { name: /Your own discipler/ })).toHaveAttribute("aria-selected", "true");
  });

  test("someone in no group is told how to join", async () => {
    renderPage({ ...leaderOnly, ledGroups: base.ledGroups.map((g) => ({ ...g, discipleCount: 0 })) });
    await userEvent.setup().click(screen.getByRole("tab", { name: /Your own discipler/ }));
    expect(screen.getByText(/You haven.t joined a discipleship group yet/)).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Your own discipler/ })).not.toHaveTextContent(/waiting/);
  });

  test("the preview keeps its own navigation and has no reviews link", async () => {
    const { container } = renderPage(base, { preview: true });
    expect(screen.getByRole("navigation", { name: "SOGP dashboard navigation" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/preview/dashboard");
    expect(screen.queryByRole("link", { name: "Weekly group reviews" })).not.toBeInTheDocument();
    await loaded();
    expect(actions.getDiscipleParticipationAction).not.toHaveBeenCalled();
    expect(ministryAction).not.toHaveBeenCalled();
    expect(markup(container)).toMatchSnapshot();
  });
});

describe("DiscipleshipPage: leading a group", () => {
  test("links to the group's weekly reviews", () => {
    renderPage(base);
    expect(screen.getByRole("link", { name: "Weekly group reviews" })).toHaveAttribute(
      "href",
      "/dashboard/sogp/reviews?group=1",
    );
  });

  test("a paused group explains itself and offers no invitation, check-ins or prayer", async () => {
    const { container } = renderPage({ ...paused, myDiscipler: null });
    await loaded();
    expect(screen.getByText(/paused by the Pleros team/)).toBeInTheDocument();
    expect(screen.queryByText("Invite someone to your group")).not.toBeInTheDocument();
    expect(screen.queryByText("Check-ins")).not.toBeInTheDocument();
    expect(screen.queryByText("Prayer requests")).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Weekly group reviews" })).not.toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("an empty group invites people and lists no one", () => {
    const { container } = renderPage(emptyGroup);
    expect(screen.getByText("Disciples (0)")).toBeInTheDocument();
    expect(screen.getByText(/No one yet. Share this group.s invite link/)).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(actions.getDiscipleParticipationAction).not.toHaveBeenCalled();
    expect(markup(container)).toMatchSnapshot();
  });
});

describe("DiscipleshipPage: the participation table", () => {
  test("shows a loading mark until the day arrives, then each disciple's day", async () => {
    const day = deferred<typeof DAYS>();
    actions.getDiscipleParticipationAction.mockReturnValue(day.promise);
    renderPage(leaderOnly);
    expect(screen.getAllByText("…").length).toBeGreaterThan(0);
    expect(actions.getDiscipleParticipationAction).toHaveBeenCalledWith(1, "2026-09-24");
    expect(ministryAction).toHaveBeenCalledWith(1, "2026-09-24");
    await act(async () => day.resolve(DAYS));
    await loaded();
    expect(screen.queryByText("…")).not.toBeInTheDocument();

    const rows = screen.getAllByRole("row");
    const grace = rows.find((row) => row.textContent?.includes("Grace Adeyemi"))!;
    expect(within(grace).getByText("1 prayer request")).toBeInTheDocument();
    expect(within(grace).getAllByText("On track").length).toBe(2);
    expect(within(grace).getByText("6")).toBeInTheDocument();
    expect(within(grace).getByText("2")).toBeInTheDocument();
    expect(within(grace).getByText("5/5")).toBeInTheDocument();

    const samuel = rows.find((row) => row.textContent?.includes("Samuel Okafor"))!;
    expect(samuel.className).toContain("bg-(--status-amber-bg)");
    expect(within(samuel).getByText("0/5")).toHaveClass("text-red-700");
    expect(within(samuel).getAllByText("Slowing down").length).toBe(2);

    const blessing = rows.find((row) => row.textContent?.includes("Blessing Eze"))!;
    expect(within(blessing).getByText("2/4")).toBeInTheDocument();
    expect(within(blessing).getAllByText("At risk").length).toBe(2);
    expect(screen.getByText(/Highlighted disciples took no part that day/)).toBeInTheDocument();
  });

  test("a day that fails to load says so", async () => {
    actions.getDiscipleParticipationAction.mockRejectedValue(new Error("nope"));
    renderPage(leaderOnly);
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load this day. Try again shortly.");
    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });

  test("steps between days within the range", async () => {
    renderPage(leaderOnly);
    await loaded();
    const user = userEvent.setup();
    const next = screen.getByRole("button", { name: "Next day" });
    const previous = screen.getByRole("button", { name: "Previous day" });
    const input = screen.getByLabelText("Day");
    expect(next).toBeDisabled();
    expect(previous).toBeEnabled();
    expect(input).toHaveValue("2026-09-24");
    expect(input).toHaveAttribute("min", "2026-09-20");
    expect(input).toHaveAttribute("max", "2026-09-24");

    await user.click(previous);
    expect(input).toHaveValue("2026-09-23");
    await vi.waitFor(() => expect(actions.getDiscipleParticipationAction).toHaveBeenCalledWith(1, "2026-09-23"));
    expect(ministryAction).toHaveBeenCalledWith(1, "2026-09-23");
    expect(next).toBeEnabled();

    fireEvent.change(input, { target: { value: "2026-09-20" } });
    expect(input).toHaveValue("2026-09-20");
    expect(previous).toBeDisabled();
    await vi.waitFor(() => expect(actions.getDiscipleParticipationAction).toHaveBeenCalledWith(1, "2026-09-20"));

    await user.click(next);
    expect(input).toHaveValue("2026-09-21");
  });

  test("with no range the table opens on today", async () => {
    renderPage({ ...leaderOnly, participationRange: null });
    await loaded();
    expect(screen.getByLabelText("Day")).toHaveValue("2026-09-24");
    expect(screen.getByRole("button", { name: "Previous day" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Next day" })).toBeDisabled();
  });

  test("a row opens to the disciple's progress, follow-up and actions", async () => {
    const { container } = renderPage(leaderOnly);
    await loaded();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Show details for Grace" }));
    const profile = screen.getByRole("region", { name: "Grace Adeyemi progress and follow-up" });
    expect(screen.getByRole("button", { name: "Hide details for Grace" })).toHaveAttribute("aria-expanded", "true");
    expect(within(profile).getByText("Pre-SOGP")).toBeInTheDocument();
    expect(within(profile).getByText("14 of 14")).toBeInTheDocument();
    expect(within(profile).getByText("9 of 24")).toBeInTheDocument();
    expect(within(profile).getByText("· 90%")).toBeInTheDocument();
    expect(within(profile).getByText("86%")).toBeInTheDocument();
    expect(within(profile).getByText("On course to qualify")).toBeInTheDocument();
    expect(within(profile).getByRole("button", { name: "Remove" })).toBeInTheDocument();
    // The mobile detail grid repeats the day and the ministry numbers.
    const detailRow = container.querySelector("#disciple-1")!;
    expect(within(detailRow as HTMLElement).getByText("Reached")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();

    // Tapping the row itself closes it again.
    await user.click(screen.getAllByText("Grace Adeyemi")[0]!);
    expect(screen.queryByRole("region", { name: "Grace Adeyemi progress and follow-up" })).not.toBeInTheDocument();
  });

  test("opening one row closes another; a disciple with nothing yet says so", async () => {
    renderPage(leaderOnly);
    await loaded();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Show details for Grace" }));
    await user.click(screen.getByRole("button", { name: "Show details for Blessing" }));
    expect(screen.queryByRole("region", { name: "Grace Adeyemi progress and follow-up" })).not.toBeInTheDocument();
    const profile = screen.getByRole("region", { name: "Blessing Eze progress and follow-up" });
    expect(within(profile).getByText("No quizzes yet")).toBeInTheDocument();
    expect(within(profile).getByText("Not yet eligible")).toBeInTheDocument();
    expect(within(profile).getByText(/No activity yet/)).toBeInTheDocument();
    expect(within(profile).getByText("0 of 24")).toBeInTheDocument();
  });

  test("messaging on WhatsApp logs the contact", async () => {
    actions.logWhatsAppContactAction.mockResolvedValue({ ok: true });
    renderPage(leaderOnly);
    await loaded();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Show details for Grace" }));
    const link = screen.getByRole("link", { name: "Message Grace on WhatsApp" });
    expect(link).toHaveAttribute("href", "https://wa.me/2348031234567");
    expect(link).toHaveAttribute("target", "_blank");
    link.addEventListener("click", (event) => event.preventDefault());
    await user.click(link);
    expect(actions.logWhatsAppContactAction).toHaveBeenCalledWith({ membershipId: 1 });
  });

  test("the preview never logs a WhatsApp contact", async () => {
    renderPage(leaderOnly, { preview: true });
    await loaded();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Show details for Grace" }));
    const link = screen.getByRole("link", { name: "Message Grace on WhatsApp" });
    link.addEventListener("click", (event) => event.preventDefault());
    await user.click(link);
    expect(actions.logWhatsAppContactAction).not.toHaveBeenCalled();
  });

  test("a disciple with no progress yet reads Not started", async () => {
    const [first, ...rest] = leaderOnly.selectedGroup.disciples;
    renderPage({
      ...leaderOnly,
      selectedGroup: {
        ...leaderOnly.selectedGroup,
        disciples: [{ ...first!, coreTotal: 0, reviewsTotal: 0, preparationDaysTotal: 0, prayerTotal: 0, prayerPercent: null }, ...rest],
      },
    });
    await loaded();
    await userEvent.setup().click(screen.getByRole("button", { name: "Show details for Grace" }));
    const profile = screen.getByRole("region", { name: "Grace Adeyemi progress and follow-up" });
    expect(within(profile).getAllByText("Not started").length).toBe(4);
  });

  test("a disciple who hasn't shared WhatsApp says so", async () => {
    renderPage(leaderOnly);
    await loaded();
    await userEvent.setup().click(screen.getByRole("button", { name: "Show details for Samuel" }));
    expect(screen.getByText("WhatsApp not shared")).toBeInTheDocument();
  });

  test("a disciple's check-ins show only their answers, privately", async () => {
    renderPage(leaderOnly);
    await loaded();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Show details for Samuel" }));
    const profile = screen.getByRole("region", { name: "Samuel Okafor progress and follow-up" });
    await user.click(within(profile).getByRole("tab", { name: "Check-ins" }));
    expect(within(profile).getByText("These group check-in responses are private to you and Samuel.")).toBeInTheDocument();
    expect(within(profile).queryByText(/trust God with my next step/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Show details for Grace" }));
    const grace = screen.getByRole("region", { name: "Grace Adeyemi progress and follow-up" });
    await user.click(within(grace).getByRole("tab", { name: "Check-ins" }));
    expect(within(grace).getByText(/trust God with my next step/)).toBeInTheDocument();

    await user.click(within(grace).getByRole("tab", { name: "Reviews" }));
    expect(within(grace).getByText("Recorded daily reviews")).toBeInTheDocument();
  });

  test("a paused group's profile has no check-ins tab", async () => {
    renderPage({ ...paused, myDiscipler: null });
    await loaded();
    await userEvent.setup().click(screen.getByRole("button", { name: "Show details for Grace" }));
    const profile = screen.getByRole("region", { name: "Grace Adeyemi progress and follow-up" });
    expect(within(profile).getByText("Group paused")).toBeInTheDocument();
    expect(within(profile).queryByRole("tab", { name: "Check-ins" })).not.toBeInTheDocument();
    expect(within(profile).getByRole("tab", { name: "Reviews" })).toBeInTheDocument();
  });

  test("removing asks first and does nothing when cancelled", async () => {
    confirm.mockReturnValue(false);
    renderPage(leaderOnly);
    await loaded();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Show details for Grace" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(confirm).toHaveBeenCalledWith("Remove Grace from your group?");
    expect(actions.removeDiscipleAction).not.toHaveBeenCalled();
  });

  test("removing is disabled while it saves and shows a failure", async () => {
    confirm.mockReturnValue(true);
    const save = deferred<{ ok: false; error: string }>();
    actions.removeDiscipleAction.mockReturnValue(save.promise);
    renderPage(leaderOnly);
    await loaded();
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Show details for Grace" }));
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(actions.removeDiscipleAction).toHaveBeenCalledWith({ membershipId: 1 });
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Remove" })).toBeDisabled());
    await act(async () => save.resolve({ ok: false, error: "Couldn't remove them." }));
    expect(await screen.findByText("Couldn't remove them.")).toHaveAttribute("role", "alert");
    expect(screen.getByRole("button", { name: "Remove" })).toBeEnabled();
  });
});

describe("DiscipleshipPage: inviting", () => {
  test("shares the invitation link and shows it with the privacy settings", () => {
    renderPage(leaderOnly);
    expect(screen.getByText("Invite someone to your group")).toBeInTheDocument();
    expect(
      screen.getByText("Share Tola's discipleship group's invitation. Membership starts only after they explicitly accept."),
    ).toBeInTheDocument();
    expect(screen.getByText("Invitation link and privacy settings")).toBeInTheDocument();
    expect(screen.getAllByText("https://pleros.org/sogp/discipleship/ab12cd34").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Let this group's disciples contact me on WhatsApp")).toBeChecked();
  });

  test("a new link asks first, then saves", async () => {
    confirm.mockReturnValueOnce(false).mockReturnValueOnce(true);
    actions.regenerateInviteLinkAction.mockResolvedValue({ ok: true });
    renderPage(leaderOnly);
    const user = userEvent.setup();
    const button = screen.getByRole("button", { name: "Create a new link" });
    await user.click(button);
    expect(confirm).toHaveBeenCalledWith("Create a new link for this group? Its old link will stop working.");
    expect(actions.regenerateInviteLinkAction).not.toHaveBeenCalled();
    await user.click(button);
    expect(actions.regenerateInviteLinkAction).toHaveBeenCalledWith({ groupId: 1 });
  });

  test("a new link is disabled while saving and shows a failure", async () => {
    confirm.mockReturnValue(true);
    const save = deferred<{ ok: false; error: string }>();
    actions.regenerateInviteLinkAction.mockReturnValue(save.promise);
    renderPage(leaderOnly);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Create a new link" }));
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Create a new link" })).toBeDisabled());
    await act(async () => save.resolve({ ok: false, error: "Couldn't make a new link." }));
    expect(await screen.findByText("Couldn't make a new link.")).toHaveAttribute("role", "alert");
    expect(screen.getByRole("button", { name: "Create a new link" })).toBeEnabled();
  });

  test("the preview makes no new link", async () => {
    confirm.mockReturnValue(true);
    renderPage(leaderOnly, { preview: true });
    await userEvent.setup().click(screen.getByRole("button", { name: "Create a new link" }));
    expect(actions.regenerateInviteLinkAction).not.toHaveBeenCalled();
  });

  test("the WhatsApp toggle changes at once and saves", async () => {
    actions.setLeaderSharesPhoneAction.mockResolvedValue({ ok: true });
    renderPage(leaderOnly);
    const toggle = screen.getByLabelText("Let this group's disciples contact me on WhatsApp");
    await userEvent.setup().click(toggle);
    expect(toggle).not.toBeChecked();
    expect(actions.setLeaderSharesPhoneAction).toHaveBeenCalledWith({ groupId: 1, sharesPhone: false });
    await vi.waitFor(() => expect(toggle).toBeEnabled());
    expect(toggle).not.toBeChecked();
  });

  test("a failed toggle rolls back with a message and is disabled while saving", async () => {
    const save = deferred<{ ok: false; error: string }>();
    actions.setLeaderSharesPhoneAction.mockReturnValue(save.promise);
    renderPage(leaderOnly);
    const toggle = screen.getByLabelText("Let this group's disciples contact me on WhatsApp");
    await userEvent.setup().click(toggle);
    expect(toggle).not.toBeChecked();
    await vi.waitFor(() => expect(toggle).toBeDisabled());
    await act(async () => save.resolve({ ok: false, error: "Couldn't save that." }));
    expect(await screen.findByText("Couldn't save that.")).toHaveAttribute("role", "alert");
    expect(toggle).toBeChecked();
    expect(toggle).toBeEnabled();
  });
});

describe("DiscipleshipPage: your own discipler", () => {
  test("shows the discipler, the waiting check-ins and how to reach them", () => {
    renderPage(memberFirst);
    expect(screen.getByText("Your discipler: Kemi")).toBeInTheDocument();
    expect(screen.getByText("1 check-in waiting for your answer.")).toBeInTheDocument();
    const link = screen.getByRole("link", { name: /Message Kemi on\s+WhatsApp/ });
    expect(link).toHaveAttribute("href", "https://wa.me/2348021234567");
    expect(screen.getByLabelText("Let Kemi contact me on WhatsApp")).toBeChecked();
  });

  test("with nothing waiting it says when you joined; no WhatsApp link when there is none", () => {
    const discipler = memberFirst.myDiscipler!;
    renderPage({
      ...memberFirst,
      myDiscipler: {
        ...discipler,
        whatsappUrl: null,
        prompts: discipler.prompts.map((prompt) => ({ ...prompt, response: { id: 1, body: "Done", updatedAt: "2026-09-23T08:00:00.000Z", leaderReply: null, leaderRepliedAt: null } })),
      } as typeof discipler,
    });
    expect(screen.getByText(/^You joined Kemi's discipleship group on /)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Message Kemi/ })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Your own discipler/ })).not.toHaveTextContent(/waiting/);
  });

  test("leaving asks first, then saves", async () => {
    confirm.mockReturnValueOnce(false).mockReturnValueOnce(true);
    actions.leaveDiscipleshipGroupAction.mockResolvedValue({ ok: true });
    renderPage(memberFirst);
    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Leave group" }));
    expect(confirm).toHaveBeenCalledWith(
      "Leave Kemi's discipleship group? Kemi won’t look after you in it any more. Your other groups don’t change.",
    );
    expect(actions.leaveDiscipleshipGroupAction).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Leave group" }));
    expect(actions.leaveDiscipleshipGroupAction).toHaveBeenCalledWith({ groupId: 91 });
  });

  test("leaving is disabled while saving and shows a failure", async () => {
    confirm.mockReturnValue(true);
    const save = deferred<{ ok: false; error: string }>();
    actions.leaveDiscipleshipGroupAction.mockReturnValue(save.promise);
    renderPage(memberFirst);
    await userEvent.setup().click(screen.getByRole("button", { name: "Leave group" }));
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Leave group" })).toBeDisabled());
    await act(async () => save.resolve({ ok: false, error: "Couldn't leave the group." }));
    expect(await screen.findByText("Couldn't leave the group.")).toHaveAttribute("role", "alert");
  });

  test("your WhatsApp consent changes at once and rolls back with a message", async () => {
    actions.setDiscipleSharesPhoneAction.mockResolvedValue({ ok: false, error: "Couldn't save that." });
    renderPage(memberFirst);
    const toggle = screen.getByLabelText("Let Kemi contact me on WhatsApp");
    await userEvent.setup().click(toggle);
    expect(actions.setDiscipleSharesPhoneAction).toHaveBeenCalledWith({ groupId: 91, sharesPhone: false });
    expect(await screen.findByText("Couldn't save that.")).toBeInTheDocument();
    expect(toggle).toBeChecked();
  });

  test("never tells a member their leader can read their answers or written work", async () => {
    renderPage(memberFirst);
    const panel = screen.getByRole("tabpanel");
    const header = screen.getByRole("heading", { level: 1 }).parentElement!;
    for (const text of [panel.textContent ?? "", header.textContent ?? ""]) {
      expect(text).not.toMatch(/quiz answers|written work|read your|reads your|see your answers|sees your answers|your answers/i);
    }
  });
});
