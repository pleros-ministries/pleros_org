// @vitest-environment happy-dom
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

import { emptyMinistryNumbers, reportableDateKeys } from "@/lib/community/ministry-report";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }), usePathname: () => "/dashboard/community/report" }));

const actions = vi.hoisted(() => ({
  declareDailyReport: vi.fn(),
  saveMeetingAction: vi.fn(),
  saveNoReasonAction: vi.fn(),
  updateMeetingAction: vi.fn(),
  deleteMinistryActivity: vi.fn(),
  markTeachingHeardAction: vi.fn(),
  logPlanReadingAction: vi.fn(),
  saveOnlineMinistryAction: vi.fn(),
  togglePrayerWatchAttendanceAction: vi.fn(),
}));
vi.mock("@/app/(site)/dashboard/community/_actions/daily-report-actions", () => ({ declareDailyReport: actions.declareDailyReport }));
vi.mock("@/app/(site)/dashboard/community/_actions/report-answer-actions", () => ({
  saveMeetingAction: actions.saveMeetingAction, saveNoReasonAction: actions.saveNoReasonAction, updateMeetingAction: actions.updateMeetingAction,
}));
vi.mock("@/app/(site)/dashboard/community/_actions/report-actions", () => ({ deleteMinistryActivity: actions.deleteMinistryActivity }));
vi.mock("@/app/(site)/dashboard/library/_actions/library-actions", () => ({ markTeachingHeardAction: actions.markTeachingHeardAction }));
vi.mock("@/app/(site)/dashboard/community/_actions/report-popup-actions", () => ({
  logPlanReadingAction: actions.logPlanReadingAction, saveOnlineMinistryAction: actions.saveOnlineMinistryAction,
}));
vi.mock("@/app/_actions/prayer-watch-actions", () => ({ togglePrayerWatchAttendanceAction: actions.togglePrayerWatchAttendanceAction }));

// The pop-ups are their own components: stand-ins show which one opened, with what, and pass back what it saves.
type Props = Record<string, unknown>;
const { sheet, describeProps } = vi.hoisted(() => {
  const describeProps = (props: Record<string, unknown>) => JSON.stringify(Object.fromEntries(Object.entries(props).filter(([, value]) => typeof value !== "function")));
  const sheet = (name: string) => function Sheet(props: Record<string, unknown>) {
    const call = (key: string, ...args: unknown[]) => (props[key] as ((...a: unknown[]) => void) | undefined)?.(...args);
    return <div data-testid={name} data-props={describeProps(props)}>
      <button type="button" onClick={() => call("onClose")}>{name}: close</button>
      {props.onSave ? <button type="button" onClick={() => call("onSave", name === "ReasonSheet" ? "Travel reasons" : { meeting: { kind: "teaching" }, kind: "teaching", led: true, summary: "Faith that works · 18:00 to 19:30" })}>{name}: save</button> : null}
      {props.onYes ? <button type="button" onClick={() => call("onYes")}>{name}: yes</button> : null}
      {props.onOptimistic ? <button type="button" onClick={() => call("onOptimistic", { teaching: "SOGP: Track 3" }, () => Promise.resolve({ ok: true }))}>{name}: optimistic</button> : null}
      {props.onChange ? <button type="button" onClick={() => call("onChange", ["afternoon"], ["14:00"])}>{name}: change</button> : null}
      {props.onChangePlan ? <button type="button" onClick={() => call("onChangePlan")}>{name}: change plan</button> : null}
    </div>;
  };
  return { sheet, describeProps };
});
vi.mock("./devotion-sheets", () => ({
  BibleFreeSheet: sheet("BibleFreeSheet"), BiblePlanSheet: sheet("BiblePlanSheet"), BibleTodaySheet: sheet("BibleTodaySheet"),
  PrayerWatchSheet: sheet("PrayerWatchSheet"), TeachingSheet: sheet("TeachingSheet"),
}));
vi.mock("./ministry-sheets", () => ({ DiscipleshipSheet: sheet("DiscipleshipSheet"), EvangelismSheet: sheet("EvangelismSheet") }));
vi.mock("./answer-sheets", async importOriginal => ({ ...(await importOriginal<typeof import("./answer-sheets")>()), MeetingSheet: sheet("MeetingSheet"), ReasonSheet: sheet("ReasonSheet") }));
vi.mock("./online-ministry-row", () => ({
  OnlineMinistryRow: (props: Props) => <li data-testid="OnlineMinistryRow" data-props={describeProps(props)}>Online ministry {String(props.number)}</li>,
}));

import { DailyReportSections } from "./daily-report-sections";

const TODAY = "2026-12-14";
const DAYS = reportableDateKeys(TODAY);
const activity = (id: number, kind: MemberActivity["kind"], extra: Partial<MemberActivity> = {}): MemberActivity => ({
  ...emptyMinistryNumbers(), id, activityDate: TODAY, kind, title: null, mode: null, platform: null, location: null, note: null, peopleCount: 0, ...extra,
} as MemberActivity);
const LESSON = { lessonId: 7, title: "Biblical Origin and Ontology", href: "/dashboard/sogp/lesson/7", heard: false, assessed: false };
const BIBLE_DAY = {
  plan: { chaptersPerDay: 2, startBook: "Romans", startChapter: 1, startedOn: "2026-10-19", day: 3, readSince: 4 },
  reading: { label: "Romans 5–6", chapters: 2, start: { book: "Romans", chapter: 5 } }, logged: null,
} as never;

type SectionsProps = ComponentProps<typeof DailyReportSections>;
const base = (extra: Partial<SectionsProps> = {}): SectionsProps => ({
  today: TODAY, days: DAYS, selected: TODAY, inline: true, enabled: true,
  activities: [], declarations: [], meetingDetails: [], pleros: [],
  devotion: { prayerWatch: [], prayerTimes: [], bible: null },
  week: Object.fromEntries(DAYS.map((key, index) => [key, index === 0 ? "partial" : index % 3 === 0 ? "missing" : "complete"])),
  assignment: { goals: 0, todos: 0, done: 0 }, online: [], popupsReady: true, lesson: LESSON, bibleDay: BIBLE_DAY,
  ...extra,
});
const answered = (extra: Partial<SectionsProps> = {}) => base({
  activities: [
    activity(1, "outreach", { mode: "offline", location: "Yaba market", reachedOffline: 3, saved: 1, peopleCount: 3 }),
    activity(2, "teaching_meeting", { title: "Faith that works", location: "Church hall", attendance: 23 }),
  ],
  devotion: { prayerWatch: ["morning", "evening"], prayerTimes: [], bible: { chapters: 2, book: "Romans", chapter: 6 } },
  assignment: { goals: 1, todos: 3, done: 2 }, online: ["whatsapp"],
  lesson: { ...LESSON, heard: true },
  noReasons: { discipleship: "Travel reasons" },
  meetingReports: [{ activityId: 2, role: "led", startsAt: "18:00:00", endsAt: "19:30:00", workers: 3, members: 20, peopleBrought: 0 }],
  edits: { 1: { activityId: 1, kind: "outreach" } as never },
  ...extra,
});

/** The page's markup, with React's generated ids made stable. */
const markup = (container: HTMLElement) => container.innerHTML.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, "_id_");
const row = (title: string) => screen.getByText(title, { selector: "b" }).closest("li") as HTMLElement;
const deferred = <T,>() => { let resolve!: (value: T) => void; const promise = new Promise<T>(r => { resolve = r; }); return { promise, resolve }; };

beforeEach(() => {
  refresh.mockReset();
  for (const action of Object.values(actions)) action.mockReset();
  actions.declareDailyReport.mockResolvedValue({ ok: true });
  window.confirm = vi.fn(() => true);
});

describe("DailyReportSections: what shows", () => {
  test("a new day: markup", () => {
    const { container } = render(<DailyReportSections {...base()} />);
    expect(markup(container)).toMatchSnapshot();
  });

  test("an answered day: markup", () => {
    const { container } = render(<DailyReportSections {...answered()} />);
    expect(markup(container)).toMatchSnapshot();
  });

  test("a view-only day without a lesson or the online row: markup", () => {
    const { container } = render(<DailyReportSections {...answered({ selected: "2026-11-30", lesson: null, online: undefined, assignment: undefined, week: null })} />);
    expect(markup(container)).toMatchSnapshot();
  });

  test("not inline, with older Teaching and pleros lines: markup", () => {
    const { container } = render(<DailyReportSections {...base({
      inline: false, lesson: null, bibleDay: undefined, popupsReady: false, devotion: undefined,
      pleros: [{ key: "sogp", detail: "Track 3" }, { key: "podcast", detail: "Episode 4" }, { key: "prayerWatch", detail: "morning watch" }] as never,
      teaching: { source: "other", otherTitle: "A sermon", note: "Notes" } as never,
    })} />);
    expect(markup(container)).toMatchSnapshot();
  });

  test("the lead line counts what's reported and names the day", () => {
    render(<DailyReportSections {...base()} />);
    expect(screen.getByText("Today, Monday 14 December · 0 of 8 reported")).toBeInTheDocument();
    render(<DailyReportSections {...answered({ selected: "2026-12-12" })} />);
    expect(screen.getByText("Saturday 12 December · 7 of 8 reported")).toBeInTheDocument();
  });

  test("numbers the tasks in Home's order, with the groups' counts", () => {
    render(<DailyReportSections {...answered()} />);
    const list = screen.getByRole("list", { name: "Your reports for Monday, 14 December" });
    expect(within(list).getAllByText(/^\d$/).map(node => node.textContent)).toEqual(["1", "2", "3", "4", "6", "7", "8", "9"]);
    expect(screen.getByTestId("OnlineMinistryRow")).toHaveTextContent("Online ministry 5");
    // Watches kept count Prayer Watch as done, with or without other times, as on You Home.
    expect(list).toHaveTextContent("Devotion· 3 of 4");
    expect(list).toHaveTextContent("Ministry· 4 of 4");
    expect(list).toHaveTextContent("Natural assignment· optional");
  });

  test("the eight days as rings, newest last, the chosen one current", () => {
    render(<DailyReportSections {...base({ selected: "2026-12-12" })} />);
    const days = within(screen.getByRole("navigation", { name: "Choose a day" })).getAllByRole("link");
    expect(days).toHaveLength(8);
    expect(days[7]).toHaveAttribute("aria-label", "Monday, 14 December: partial");
    expect(days[7]).toHaveAttribute("data-today", "");
    expect(screen.getByRole("link", { name: "Saturday, 12 December: complete" })).toHaveAttribute("aria-current", "page");
  });

  test("a view-only day says so and offers nothing to add", () => {
    render(<DailyReportSections {...base({ selected: "2026-11-30" })} />);
    expect(screen.getByText("This day is view only. Reports can be changed for today and the previous seven days.")).toBeInTheDocument();
    expect(screen.queryByText("You can report up to 7 days back.")).not.toBeInTheDocument();
    expect(row("Evangelism")).toHaveTextContent("Not answered");
    expect(within(row("Meetings")).queryByRole("button", { name: "Yes" })).not.toBeInTheDocument();
    expect(screen.queryByText(/None this day/)).not.toBeInTheDocument();
  });

  test("says the report was submitted once it has been", () => {
    render(<DailyReportSections {...answered({ declarations: [{ category: "devotional", declaration: "confirmed" }] })} />);
    expect(screen.getByText("Submitted to your oversight for today")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Submit/ })).not.toBeInTheDocument();
  });

  test("who has seen a submitted report is said at the top, above the days' rows", () => {
    const seenBy = [{ name: "Tunde Bakare" }];
    const { rerender } = render(<DailyReportSections {...answered({ seenBy })} />);
    expect(screen.queryByText("Seen by Tunde Bakare")).not.toBeInTheDocument();
    rerender(<DailyReportSections {...answered({ seenBy, declarations: [{ category: "devotional", declaration: "confirmed" }] })} />);
    expect(screen.getByText("Seen by Tunde Bakare").compareDocumentPosition(row("Evangelism"))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  test("natural assignment opens its page for the day", () => {
    render(<DailyReportSections {...answered({ selected: "2026-12-12" })} />);
    expect(screen.getByRole("link", { name: "Open your natural assignment" })).toHaveAttribute("href", "/dashboard/community/report/assignment?day=2026-12-12");
    expect(row("Natural assignment")).toHaveTextContent("1 goal · 2 of 3 to-dos done");
  });

  test("the assessment opens the lesson", () => {
    render(<DailyReportSections {...base()} />);
    expect(screen.getByRole("link", { name: "Answer" })).toHaveAttribute("href", LESSON.href);
    expect(row("Assessment")).toHaveTextContent("A few questions on today’s teaching");
  });

  test("not inline, adding evangelism goes to the step form", () => {
    render(<DailyReportSections {...base({ inline: false })} />);
    expect(within(row("Evangelism")).getByRole("link", { name: "Yes" })).toHaveAttribute("href", "/dashboard/community/report/new?day=2026-12-14&category=ministry");
  });
});

describe("DailyReportSections: Submit (Pastor, 15 December 2026)", () => {
  const submitButton = () => screen.getByRole("button", { name: "Submit today’s report" });

  test("never sends by itself, even with every part answered", async () => {
    render(<DailyReportSections {...answered()} />);
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(actions.declareDailyReport).not.toHaveBeenCalled();
    expect(submitButton()).toBeEnabled();
    expect(screen.getByText("Your oversight sees this report once you submit it.")).toBeInTheDocument();
  });

  test("waits on the parts still to answer, naming them", () => {
    render(<DailyReportSections {...base()} />);
    expect(submitButton()).toBeDisabled();
    expect(screen.getByText("Answer Online ministry, Evangelism, Discipleship and Meetings, then submit.")).toBeInTheDocument();
  });

  test("submitting confirms the day and says so at once", async () => {
    render(<DailyReportSections {...answered()} />);
    await userEvent.click(submitButton());
    expect(screen.getByText("Submitted to your oversight for today")).toBeInTheDocument();
    await vi.waitFor(() => expect(actions.declareDailyReport).toHaveBeenCalledWith({ dateKey: TODAY, category: "devotional", declaration: "confirmed" }));
    expect(actions.declareDailyReport).toHaveBeenCalledTimes(1);
  });

  test("a failed submit comes back with a message", async () => {
    actions.declareDailyReport.mockResolvedValueOnce({ ok: false, error: "Couldn’t submit that. Check your connection and try again." });
    render(<DailyReportSections {...answered()} />);
    await userEvent.click(submitButton());
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t submit that.");
    expect(submitButton()).toBeInTheDocument();
  });

  test("an earlier day names its weekday; a preview submits on screen only", async () => {
    render(<DailyReportSections {...answered({ selected: "2026-12-12", preview: true })} />);
    await userEvent.click(screen.getByRole("button", { name: "Submit Saturday’s report" }));
    expect(screen.getByText("Submitted to your oversight for this day")).toBeInTheDocument();
    expect(actions.declareDailyReport).not.toHaveBeenCalled();
  });

  test("a view-only day has no Submit", () => {
    render(<DailyReportSections {...answered({ selected: "2026-11-30" })} />);
    expect(screen.queryByRole("button", { name: /Submit/ })).not.toBeInTheDocument();
  });
});

describe("DailyReportSections: devotion", () => {
  test("Prayer Watch opens to its watches and folds shut", async () => {
    render(<DailyReportSections {...base()} />);
    const toggle = screen.getByRole("button", { name: "Hide the watches" });
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    await userEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Show the watches" })).toHaveAttribute("aria-expanded", "false");
  });

  test("ticking a watch shows at once and rolls back with a message", async () => {
    actions.togglePrayerWatchAttendanceAction.mockResolvedValue({ error: "That couldn’t be saved." });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "Tick Morning" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That couldn’t be saved.");
    expect(row("Prayer Watch")).toHaveTextContent("Tap each watch you kept");
  });

  test("a watch that saves counts at once", async () => {
    actions.togglePrayerWatchAttendanceAction.mockResolvedValue({ error: null });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "Tick Morning" }));
    expect(row("Prayer Watch")).toHaveTextContent("1 of 3 watches kept");
    expect(screen.getByText("Today, Monday 14 December · 1 of 8 reported")).toBeInTheDocument();
  });

  test("Another time opens the Prayer Watch sheet, which updates the row", async () => {
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "Another time" }));
    await userEvent.click(screen.getByRole("button", { name: "PrayerWatchSheet: change" }));
    expect(row("Prayer Watch")).toHaveTextContent("1 of 3 watches kept · and other times");
    await userEvent.click(screen.getByRole("button", { name: "PrayerWatchSheet: close" }));
    expect(screen.queryByTestId("PrayerWatchSheet")).not.toBeInTheDocument();
  });

  test("the planned reading ticks in one tap, saved behind", async () => {
    actions.logPlanReadingAction.mockResolvedValue({ ok: true });
    render(<DailyReportSections {...base()} />);
    expect(row("Bible reading")).toHaveTextContent("Romans 5–6 · 2 chapters");
    await userEvent.click(screen.getByRole("button", { name: "I’ve read it" }));
    expect(row("Bible reading")).toHaveTextContent("Read Romans 5–6");
    expect(screen.getByRole("button", { name: "Bible reading recorded" })).toBeInTheDocument();
    expect(actions.logPlanReadingAction).toHaveBeenCalledWith({ dateKey: TODAY });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed reading rolls back with a message", async () => {
    actions.logPlanReadingAction.mockResolvedValue({ ok: false, error: "No plan yet." });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "I’ve read it" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("No plan yet.");
    expect(row("Bible reading")).toHaveTextContent("Romans 5–6 · 2 chapters");
  });

  test("a thrown reading save says to try again", async () => {
    actions.logPlanReadingAction.mockRejectedValue(new Error("offline"));
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "I’ve read it" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That couldn’t be saved. Try again.");
  });

  test("Bible reading's words open today's sheet, which can change the plan", async () => {
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: /Bible reading/ }));
    expect(screen.getByTestId("BibleTodaySheet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "BibleTodaySheet: change plan" }));
    expect(screen.getByTestId("BiblePlanSheet")).toBeInTheDocument();
  });

  test("without a plan, Bible reading opens the plan picker; without pop-ups, the free sheet", async () => {
    render(<DailyReportSections {...base({ bibleDay: { plan: null, reading: null, logged: null } })} />);
    expect(row("Bible reading")).toHaveTextContent("Choose a chapters-a-day plan");
    await userEvent.click(screen.getByRole("button", { name: "Report Bible reading" }));
    expect(screen.getByTestId("BiblePlanSheet")).toBeInTheDocument();
  });

  test("without pop-ups, Bible reading opens the free sheet", async () => {
    render(<DailyReportSections {...base({ bibleDay: undefined, popupsReady: false })} />);
    expect(row("Bible reading")).toHaveTextContent("Not recorded");
    await userEvent.click(screen.getByRole("button", { name: "Report Bible reading" }));
    expect(screen.getByTestId("BibleFreeSheet")).toBeInTheDocument();
  });

  test("marking the teaching listened shows at once and saves", async () => {
    actions.markTeachingHeardAction.mockResolvedValue({ ok: true });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark as listened" }));
    expect(row("Hearing the word")).toHaveTextContent("Listened · Biblical Origin and Ontology");
    expect(actions.markTeachingHeardAction).toHaveBeenCalledWith({ lessonId: 7, heard: true });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a teaching heard on an earlier day keeps its tick but doesn't count for today", () => {
    render(<DailyReportSections {...base({ lesson: { ...LESSON, heard: true, heardEarlier: true } })} />);
    expect(within(row("Hearing the word")).getByRole("button", { name: "Listened" })).toBeInTheDocument();
    expect(screen.getByText("Today, Monday 14 December · 0 of 8 reported")).toBeInTheDocument();
  });

  test("a tick belongs to its teaching, never to the next one", async () => {
    actions.markTeachingHeardAction.mockResolvedValue({ ok: true });
    const { rerender } = render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark as listened" }));
    rerender(<DailyReportSections {...base({ lesson: { ...LESSON, lessonId: 8, title: "The next teaching" } })} />);
    expect(row("Hearing the word")).not.toHaveTextContent("Listened");
  });

  test("a failed listened tick rolls back with a message", async () => {
    actions.markTeachingHeardAction.mockResolvedValue({ ok: false, error: "Couldn’t save that." });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark as listened" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that.");
    expect(screen.getByRole("button", { name: "Mark as listened" })).toBeInTheDocument();
  });

  test("a thrown listened tick says to check the connection", async () => {
    actions.markTeachingHeardAction.mockRejectedValue(new Error("offline"));
    render(<DailyReportSections {...base()} />);
    await userEvent.click(screen.getByRole("button", { name: "Mark as listened" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that. Check your connection and try again.");
  });

  test("Hearing the word's words open the Teaching sheet, whose save shows at once", async () => {
    render(<DailyReportSections {...base({ lesson: null })} />);
    expect(row("Hearing the word")).toHaveTextContent("SOGP, podcast or other");
    await userEvent.click(screen.getByRole("button", { name: "Report what you heard" }));
    await userEvent.click(screen.getByRole("button", { name: "TeachingSheet: optimistic" }));
    expect(row("Hearing the word")).toHaveTextContent("SOGP: Track 3");
  });

  test("a preview keeps the devotion pop-ups shut and saves nothing", async () => {
    render(<DailyReportSections {...base({ preview: true })} />);
    await userEvent.click(screen.getByRole("button", { name: "Another time" }));
    expect(screen.queryByTestId("PrayerWatchSheet")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "I’ve read it" }));
    expect(row("Bible reading")).toHaveTextContent("Read Romans 5–6");
    await userEvent.click(screen.getByRole("button", { name: "Mark as listened" }));
    expect(actions.logPlanReadingAction).not.toHaveBeenCalled();
    expect(actions.markTeachingHeardAction).not.toHaveBeenCalled();
  });
});

describe("DailyReportSections: ministry", () => {
  test("Yes opens the evangelism and discipleship pop-ups", async () => {
    render(<DailyReportSections {...base()} />);
    await userEvent.click(within(row("Evangelism")).getByRole("button", { name: "Yes" }));
    expect(screen.getByTestId("EvangelismSheet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "EvangelismSheet: close" }));
    await userEvent.click(within(row("Discipleship")).getByRole("button", { name: "Yes" }));
    expect(screen.getByTestId("DiscipleshipSheet")).toBeInTheDocument();
  });

  test("a preview keeps the ministry pop-ups shut", async () => {
    render(<DailyReportSections {...base({ preview: true })} />);
    await userEvent.click(within(row("Evangelism")).getByRole("button", { name: "Yes" }));
    expect(screen.queryByTestId("EvangelismSheet")).not.toBeInTheDocument();
  });

  test("No asks for a reason, shows it at once and saves it", async () => {
    actions.saveNoReasonAction.mockResolvedValue({ ok: true });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(within(row("Evangelism")).getByRole("button", { name: "No" }));
    await userEvent.click(screen.getByRole("button", { name: "ReasonSheet: save" }));
    expect(row("Evangelism")).toHaveTextContent("Travel reasons");
    expect(within(row("Evangelism")).getByRole("img", { name: "Nothing to report" })).toBeInTheDocument();
    expect(actions.saveNoReasonAction).toHaveBeenCalledWith({ dateKey: TODAY, part: "evangelism", reason: "Travel reasons" });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed reason rolls back with a message", async () => {
    actions.saveNoReasonAction.mockResolvedValue({ ok: false, error: "Couldn’t save the reason." });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(within(row("Discipleship")).getByRole("button", { name: "No" }));
    await userEvent.click(screen.getByRole("button", { name: "ReasonSheet: save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save the reason.");
    expect(row("Discipleship")).toHaveTextContent("Did you disciple anyone today?");
  });

  test("Change to Yes in the reason sheet opens the part's pop-up", async () => {
    render(<DailyReportSections {...base()} />);
    await userEvent.click(within(row("Discipleship")).getByRole("button", { name: "No" }));
    await userEvent.click(screen.getByRole("button", { name: "ReasonSheet: yes" }));
    expect(screen.queryByTestId("ReasonSheet")).not.toBeInTheDocument();
    expect(screen.getByTestId("DiscipleshipSheet")).toBeInTheDocument();
  });

  test("a part answered No reopens its reason with what was given", async () => {
    render(<DailyReportSections {...answered()} />);
    await userEvent.click(within(row("Discipleship")).getByRole("button", { name: /Discipleship/ }));
    expect(JSON.parse(screen.getByTestId("ReasonSheet").dataset.props!)).toMatchObject({ part: "discipleship", initial: "Travel reasons" });
  });

  test("saved evangelism shows as done, with Add another and Edit", async () => {
    render(<DailyReportSections {...answered()} />);
    expect(row("Evangelism")).toHaveTextContent("3 people reached · 1 saved");
    await userEvent.click(within(row("Evangelism")).getByRole("button", { name: "Add another" }));
    expect(screen.getByTestId("EvangelismSheet")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "EvangelismSheet: close" }));
    await userEvent.click(within(row("Evangelism")).getByRole("button", { name: "Show who you reported for Evangelism" }));
    await userEvent.click(within(row("Evangelism")).getByRole("button", { name: "Edit" }));
    expect(JSON.parse(screen.getByTestId("EvangelismSheet").dataset.props!)).toMatchObject({ initial: { activityId: 1, kind: "outreach" } });
  });

  // Folded until tapped, with the names saved (user, 14 December 2026; mockup /preview/dashboard-v3/report-saved-people).
  const discipled = () => answered({
    activities: [activity(5, "follow_up", { peopleCount: 2 })], noReasons: {},
    edits: { 5: { activityId: 5, kind: "follow_up", actions: ["prayed", "bible_study"], contactOutcomes: {},
      contacts: [{ key: "p:1", name: "Tolu Adebayo", phone: null, email: null, note: null }, { key: "p:2", name: "Kemi Okafor", phone: null, email: null, note: null }] } as never },
  });

  test("saved discipleship folds its names away under a count", async () => {
    render(<DailyReportSections {...discipled()} />);
    expect(row("Discipleship")).toHaveTextContent("2 people followed up");
    const toggle = within(row("Discipleship")).getByRole("button", { name: "Show who you reported for Discipleship" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(row("Discipleship")).toHaveTextContent("Tolu Adebayo");
    expect(row("Discipleship")).toHaveTextContent("Kemi Okafor");
    expect(row("Discipleship")).toHaveTextContent("Prayed together · Bible study");
    expect(row("Discipleship")).not.toHaveTextContent("follow-ups");
  });

  test("evangelism names who was saved, filled or healed", async () => {
    render(<DailyReportSections {...answered({ edits: { 1: { activityId: 1, kind: "outreach", actions: [], contactOutcomes: { "p:1": ["saved"] },
      contacts: [{ key: "p:1", name: "Tunde Bakare", phone: null, email: null, note: null }, { key: "p:2", name: "Grace Eze", phone: null, email: null, note: null }] } as never } })} />);
    await userEvent.click(within(row("Evangelism")).getByRole("button", { name: "Show who you reported for Evangelism" }));
    expect(within(row("Evangelism")).getByText("Tunde Bakare").closest("li")).toHaveTextContent("Saved");
    expect(within(row("Evangelism")).getByText("Grace Eze").closest("li")).not.toHaveTextContent("Saved");
  });

  test("Remove asks first, then removes the report", async () => {
    actions.deleteMinistryActivity.mockResolvedValue({ ok: true });
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<DailyReportSections {...discipled()} />);
    await userEvent.click(within(row("Discipleship")).getByRole("button", { name: "Show who you reported for Discipleship" }));
    await userEvent.click(within(row("Discipleship")).getByRole("button", { name: "Remove" }));
    expect(confirm).toHaveBeenCalled();
    await vi.waitFor(() => expect(actions.deleteMinistryActivity).toHaveBeenCalledWith(5));
    confirm.mockRestore();
  });

  test("an older nothing for ministry answers both parts", () => {
    render(<DailyReportSections {...base({ declarations: [{ category: "ministry", declaration: "nil" }] })} />);
    expect(row("Evangelism")).toHaveTextContent("Nothing today");
    expect(row("Discipleship")).toHaveTextContent("Nothing today");
  });
});

/** Clicks a meeting's Edit or Remove once it's enabled: an answered day sends itself on load, and saves wait for that. */
async function clickMeeting(name: "Edit" | "Remove") {
  const button = within(row("Meetings")).getByRole("button", { name });
  await vi.waitFor(() => expect(button).toBeEnabled());
  await userEvent.click(button);
}

describe("DailyReportSections: meetings", () => {
  test("a new meeting shows at once as saving and saves", async () => {
    const save = deferred<{ ok: true }>();
    actions.saveMeetingAction.mockReturnValue(save.promise);
    render(<DailyReportSections {...base()} />);
    await userEvent.click(within(row("Meetings")).getByRole("button", { name: "Yes" }));
    await userEvent.click(screen.getByRole("button", { name: "MeetingSheet: save" }));
    expect(row("Meetings")).toHaveTextContent("1 meeting");
    expect(row("Meetings")).toHaveTextContent("Teaching meeting · you led it");
    expect(row("Meetings")).toHaveTextContent("Saving… Faith that works · 18:00 to 19:30");
    expect(actions.saveMeetingAction).toHaveBeenCalledWith({ dateKey: TODAY, meeting: { kind: "teaching" } });
    await act(async () => save.resolve({ ok: true }));
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed meeting goes with a message", async () => {
    actions.saveMeetingAction.mockResolvedValue({ ok: false, error: "Couldn’t save the meeting." });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(within(row("Meetings")).getByRole("button", { name: "Yes" }));
    await userEvent.click(screen.getByRole("button", { name: "MeetingSheet: save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save the meeting.");
    expect(row("Meetings")).toHaveTextContent("Did you attend a meeting today?");
  });

  test("a preview's meeting stays on screen without saving", async () => {
    render(<DailyReportSections {...base({ preview: true })} />);
    await userEvent.click(within(row("Meetings")).getByRole("button", { name: "Yes" }));
    await userEvent.click(screen.getByRole("button", { name: "MeetingSheet: save" }));
    expect(row("Meetings")).toHaveTextContent("Faith that works · 18:00 to 19:30");
    expect(row("Meetings")).not.toHaveTextContent("Saving…");
    expect(actions.saveMeetingAction).not.toHaveBeenCalled();
  });

  test("No on Meetings asks for a reason", async () => {
    actions.saveNoReasonAction.mockResolvedValue({ ok: true });
    render(<DailyReportSections {...base()} />);
    await userEvent.click(within(row("Meetings")).getByRole("button", { name: "No" }));
    await userEvent.click(screen.getByRole("button", { name: "ReasonSheet: yes" }));
    expect(await screen.findByTestId("MeetingSheet")).toBeInTheDocument();
  });

  test("a saved meeting reopens with its answers and shows the change at once", async () => {
    const save = deferred<{ ok: true }>();
    actions.updateMeetingAction.mockReturnValue(save.promise);
    render(<DailyReportSections {...answered()} />);
    expect(row("Meetings")).toHaveTextContent("Teaching meeting · you led it");
    await clickMeeting("Edit");
    expect(JSON.parse((await screen.findByTestId("MeetingSheet")).dataset.props!)).toMatchObject({
      initial: { kind: "teaching", role: "led", brought: 0, emphasis: "Faith that works", from: "18:00", to: "19:30", venue: "Church hall", workers: 3, members: 20, note: "" },
      ministry: "Evangelism: 3 offline · 1 saved",
    });
    await userEvent.click(screen.getByRole("button", { name: "MeetingSheet: save" }));
    expect(row("Meetings")).toHaveTextContent("Faith that works · 18:00 to 19:30");
    expect(actions.updateMeetingAction).toHaveBeenCalledWith({ dateKey: TODAY, activityId: 2, meeting: { kind: "teaching" } });
    await act(async () => save.resolve({ ok: true }));
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed meeting change says so", async () => {
    actions.updateMeetingAction.mockResolvedValue({ ok: false, error: "Couldn’t change the meeting." });
    render(<DailyReportSections {...answered()} />);
    await clickMeeting("Edit");
    await userEvent.click(screen.getByRole("button", { name: "MeetingSheet: save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t change the meeting.");
  });

  test("Remove deletes the meeting, with the buttons off while it goes", async () => {
    const remove = deferred<{ ok: true }>();
    actions.deleteMinistryActivity.mockReturnValue(remove.promise);
    render(<DailyReportSections {...answered()} />);
    const meetingRow = row("Meetings");
    await clickMeeting("Remove");
    await vi.waitFor(() => expect(actions.deleteMinistryActivity).toHaveBeenCalledWith(2));
    expect(within(meetingRow).getByRole("button", { name: "Remove" })).toBeDisabled();
    expect(within(meetingRow).getByRole("button", { name: "Edit" })).toBeDisabled();
    await act(async () => remove.resolve({ ok: true }));
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("a failed remove shows its message", async () => {
    actions.deleteMinistryActivity.mockResolvedValue({ ok: false, error: "Couldn’t remove that." });
    render(<DailyReportSections {...answered()} />);
    await clickMeeting("Remove");
    expect(await screen.findByRole("alert", {}, { timeout: 3000 })).toHaveTextContent("Couldn’t remove that.");
  });

  test("a preview shows saved meetings without Edit or Remove", () => {
    render(<DailyReportSections {...answered({ preview: true })} />);
    expect(within(row("Meetings")).queryByRole("button", { name: "Remove" })).not.toBeInTheDocument();
  });

  test("an older meeting without details shows as an activity card", () => {
    render(<DailyReportSections {...answered({ meetingReports: [] })} />);
    expect(within(row("Meetings")).queryByText("Teaching meeting · you led it")).not.toBeInTheDocument();
    expect(row("Meetings")).toHaveTextContent("Faith that works");
  });
});
