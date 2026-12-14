// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const replyToThread = vi.fn();
const closeQaThread = vi.fn();
const reopenQaThread = vi.fn();
const fetchThreadMessages = vi.fn();
const updateQaThreadAssignment = vi.fn();
vi.mock("@/app/ppc/_actions/qa-actions", () => ({
  replyToThread: (input: unknown) => replyToThread(input),
  closeQaThread: (id: number) => closeQaThread(id),
  reopenQaThread: (id: number) => reopenQaThread(id),
  fetchThreadMessages: (id: number) => fetchThreadMessages(id),
  updateQaThreadAssignment: (id: number, to: string | null) => updateQaThreadAssignment(id, to),
}));

import { QaInboxClient } from "@/components/ppc/qa-inbox-client";

type Props = ComponentProps<typeof QaInboxClient>;
type Thread = Props["threads"][number];

const thread = (overrides: Partial<Thread> & Pick<Thread, "id" | "subject">): Thread => ({
  userId: "student-1",
  lessonId: 10,
  assignedToId: null,
  status: "open",
  createdAt: "2026-12-10T12:00:00.000Z",
  studentName: "Ada Obi",
  studentEmail: "ada@example.com",
  lessonTitle: "Foundations of faith",
  levelId: 1,
  lessonNumber: 3,
  ...overrides,
});

const THREADS: Thread[] = [
  thread({ id: 1, subject: "Grace question", assignedToId: "staff-me" }),
  thread({
    id: 2,
    subject: "Prayer watch timing",
    studentName: "Bola Ade",
    studentEmail: "bola@example.com",
    lessonTitle: "Watching in prayer",
    levelId: 2,
    lessonNumber: 7,
    assignedToId: "staff-other",
  }),
  thread({ id: 3, subject: "Answered one", status: "answered", createdAt: "2026-11-02T12:00:00.000Z" }),
  thread({ id: 4, subject: "Closed one", status: "closed", levelId: 3, createdAt: "" }),
];

const STAFF = [
  { id: "staff-me", name: "Me Myself", email: "me@example.com" },
  { id: "staff-other", name: "Tolu Staff", email: "tolu@example.com" },
];

const messagesFor = (id: number) => ({
  messages: [
    {
      id: id * 10,
      authorName: `Student ${id}`,
      authorRole: "student",
      content: `Question body ${id}`,
      createdAt: "2026-12-10T12:00:00.000Z",
    },
  ],
});

function setup(props: Partial<Props> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const allProps: Props = {
    threads: THREADS,
    currentStaffId: "staff-me",
    currentStaffRole: "admin",
    staffOptions: STAFF,
    ...props,
  };
  const view = render(
    <QueryClientProvider client={queryClient}>
      <QaInboxClient {...allProps} />
    </QueryClientProvider>,
  );
  const rerender = (next: Partial<Props>) =>
    view.rerender(
      <QueryClientProvider client={queryClient}>
        <QaInboxClient {...allProps} {...next} />
      </QueryClientProvider>,
    );
  return { ...view, invalidate, rerender, user: userEvent.setup() };
}

const table = () => screen.getByRole("table");
const tableRow = (subject: string) => within(table()).getByText(subject).closest("tr")!;
const tableSubjects = () =>
  within(table())
    .queryAllByRole("row")
    .slice(1)
    .map((row) => row.querySelector("td")?.textContent);
const detail = () => screen.getByText("Assignment", { selector: "p" }).closest(".grid.gap-3") as HTMLElement;
const tab = (label: string) => screen.getByRole("button", { name: new RegExp(`^${label}\\s*\\d+$`) });

beforeEach(() => {
  for (const fn of [replyToThread, closeQaThread, reopenQaThread, fetchThreadMessages, updateQaThreadAssignment]) {
    fn.mockReset();
  }
  fetchThreadMessages.mockImplementation(async (id: number) => messagesFor(id));
  closeQaThread.mockResolvedValue(undefined);
  reopenQaThread.mockResolvedValue(undefined);
});

describe("QaInboxClient: list and filters", () => {
  test("renders the markup unchanged", async () => {
    const { container } = setup();
    await screen.findByText("Question body 1");
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("renders the closed-thread view for an instructor unchanged", async () => {
    const { container, user } = setup({ currentStaffRole: "instructor" });
    await screen.findByText("Question body 1");
    await user.click(tab("Closed"));
    await screen.findByText("Question body 4");
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("tabs show counts and the Open tab is the default", () => {
    setup();
    expect(tab("Open")).toHaveTextContent("Open2");
    expect(tab("Answered")).toHaveTextContent("Answered1");
    expect(tab("Closed")).toHaveTextContent("Closed1");
    expect(tab("All")).toHaveTextContent("All4");
    expect(tab("Open").querySelector("span")).toHaveClass("bg-[var(--color-brand-blue)]");
    expect(tab("All").querySelector("span")).toHaveClass("bg-zinc-100");
    expect(tableSubjects()).toEqual(["Grace question", "Prayer watch timing"]);
  });

  test("switching tabs filters by status", async () => {
    const { user } = setup();
    await user.click(tab("Answered"));
    expect(tableSubjects()).toEqual(["Answered one"]);
    await user.click(tab("All"));
    expect(tableSubjects()).toEqual(["Grace question", "Prayer watch timing", "Answered one", "Closed one"]);
  });

  test("rows show student, level, lesson, status badge, assignee and date", () => {
    setup();
    const row = tableRow("Prayer watch timing");
    expect(row).toHaveTextContent("Bola Ade");
    expect(within(row).getByText("L2")).toHaveClass("bg-[var(--color-brand-blue)]");
    expect(within(row).getByText("L7")).toBeInTheDocument();
    expect(within(row).getByText("open")).toHaveClass("bg-amber-50");
    expect(within(row).getByText("Tolu Staff")).toBeInTheDocument();
    expect(within(row).getByText("Dec 10")).toBeInTheDocument();
    expect(within(tableRow("Grace question")).getByText("You")).toBeInTheDocument();
  });

  test("non-open badges use the default variant, a missing date says so, unassigned says so", async () => {
    const { user } = setup();
    await user.click(tab("All"));
    expect(within(tableRow("Answered one")).getByText("answered")).toHaveClass("bg-zinc-100");
    expect(within(tableRow("Answered one")).getByText("Nov 2")).toBeInTheDocument();
    expect(within(tableRow("Answered one")).getByText("Unassigned")).toBeInTheDocument();
    expect(within(tableRow("Closed one")).getByText("No date")).toBeInTheDocument();
  });

  test("an assignee not in the staff list reads Assigned", () => {
    setup({ threads: [thread({ id: 9, subject: "Mystery", assignedToId: "gone" })] });
    expect(within(tableRow("Mystery")).getByText("Assigned")).toBeInTheDocument();
  });

  test("search matches subject, student, email, lesson title and lesson number", async () => {
    const { user } = setup();
    const search = screen.getByPlaceholderText("Search by subject, student, or lesson");
    await user.type(search, "bola");
    expect(tableSubjects()).toEqual(["Prayer watch timing"]);
    await user.clear(search);
    await user.type(search, "l3");
    expect(tableSubjects()).toEqual(["Grace question"]);
  });

  test("level filter lists the levels present, sorted", async () => {
    const { user } = setup();
    const level = screen.getByRole("combobox", { name: "Filter by level" });
    expect(within(level).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "All levels",
      "Level 1",
      "Level 2",
      "Level 3",
    ]);
    await user.selectOptions(level, "2");
    expect(tableSubjects()).toEqual(["Prayer watch timing"]);
  });

  test("assignment filter narrows to mine or unassigned", async () => {
    const { user } = setup();
    const scope = screen.getByRole("combobox", { name: "Filter by assignment" });
    await user.selectOptions(scope, "mine");
    expect(tableSubjects()).toEqual(["Grace question"]);
    await user.selectOptions(scope, "unassigned");
    expect(screen.getByText("No threads match this inbox view")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });

  test("with no threads it says so and asks to select a thread", () => {
    setup({ threads: [] });
    expect(screen.getByText("No threads match this inbox view")).toBeInTheDocument();
    expect(screen.getByText("Select a thread to view")).toBeInTheDocument();
    expect(fetchThreadMessages).not.toHaveBeenCalled();
  });

  test("fresh threads from the server replace the local list", async () => {
    const { rerender } = setup();
    await screen.findByText("Question body 1");
    rerender({ threads: [thread({ id: 5, subject: "Brand new" })] });
    expect(tableSubjects()).toEqual(["Brand new"]);
    expect(await screen.findByText("Question body 5")).toBeInTheDocument();
  });
});

describe("QaInboxClient: selecting a thread", () => {
  test("selects the first visible thread and loads its messages", async () => {
    setup();
    expect(tableRow("Grace question")).toHaveAttribute("aria-selected", "true");
    expect(tableRow("Prayer watch timing")).toHaveAttribute("aria-selected", "false");
    expect(within(detail()).getByText("Grace question")).toHaveClass("text-sm");
    expect(within(detail()).getByText("ada@example.com")).toBeInTheDocument();
    expect(within(detail()).getByText("Foundations of faith (L3)")).toBeInTheDocument();
    expect(detail().querySelector(".animate-spin")).not.toBeNull();
    expect(await screen.findByText("Question body 1")).toBeInTheDocument();
    expect(detail().querySelector(".animate-spin")).toBeNull();
    expect(fetchThreadMessages).toHaveBeenCalledWith(1);
  });

  test("clicking a row selects it", async () => {
    const { user } = setup();
    await screen.findByText("Question body 1");
    await user.click(tableRow("Prayer watch timing"));
    expect(tableRow("Prayer watch timing")).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByText("Question body 1")).not.toBeInTheDocument();
    expect(await screen.findByText("Question body 2")).toBeInTheDocument();
  });

  test("Enter and Space on a row select it; other keys do not", async () => {
    const { user } = setup();
    await screen.findByText("Question body 1");
    tableRow("Prayer watch timing").focus();
    await user.keyboard("a");
    expect(tableRow("Prayer watch timing")).toHaveAttribute("aria-selected", "false");
    await user.keyboard("{Enter}");
    expect(tableRow("Prayer watch timing")).toHaveAttribute("aria-selected", "true");
    await screen.findByText("Question body 2");
    tableRow("Grace question").focus();
    await user.keyboard(" ");
    expect(tableRow("Grace question")).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText("Question body 1")).toBeInTheDocument();
  });

  test("the phone list's buttons select too and mark the selection", async () => {
    const { user } = setup();
    await screen.findByText("Question body 1");
    const phoneButtons = screen
      .getAllByRole("button")
      .filter((button) => button.closest(".md\\:hidden"));
    expect(phoneButtons).toHaveLength(2);
    expect(phoneButtons[0]).toHaveClass("border-zinc-400");
    expect(phoneButtons[1]).toHaveTextContent("Prayer watch timingBola AdeL2L7Tolu Staffopen");
    await user.click(phoneButtons[1]);
    expect(tableRow("Prayer watch timing")).toHaveAttribute("aria-selected", "true");
    expect(phoneButtons[1]).toHaveClass("border-zinc-400");
  });

  test("filtering the selected thread away moves the selection to the first visible", async () => {
    const { user } = setup();
    await screen.findByText("Question body 1");
    await user.type(screen.getByPlaceholderText("Search by subject, student, or lesson"), "prayer");
    expect(tableRow("Prayer watch timing")).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText("Question body 2")).toBeInTheDocument();
  });

  test("a message load error shows as feedback", async () => {
    fetchThreadMessages.mockResolvedValue({ error: "Thread not found", messages: [] });
    setup();
    expect(await screen.findByText("Thread not found")).toBeInTheDocument();
    expect(detail().querySelector(".animate-spin")).toBeNull();
  });

  test("messages without author fields fall back to Unknown", async () => {
    fetchThreadMessages.mockResolvedValue({
      messages: [{ id: 1, content: "Who wrote this", createdAt: "2026-12-10T12:00:00.000Z" }],
    });
    setup();
    expect(await screen.findByText("Who wrote this")).toBeInTheDocument();
    expect(screen.getByText("Unknown")).toBeInTheDocument();
  });
});

describe("QaInboxClient: replying", () => {
  test("Send reply is disabled until there is text", async () => {
    const { user } = setup();
    await screen.findByText("Question body 1");
    const send = screen.getByRole("button", { name: "Send reply" });
    expect(send).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "   ");
    expect(send).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Hello");
    expect(send).toBeEnabled();
  });

  test("a reply saves, marks the thread answered and mine, reloads messages and refreshes the cache", async () => {
    replyToThread.mockResolvedValue({ success: true });
    const { user, invalidate } = setup();
    await user.click(tab("All"));
    await screen.findByText("Question body 1");
    await user.click(tableRow("Prayer watch timing"));
    await screen.findByText("Question body 2");
    fetchThreadMessages.mockResolvedValue({
      messages: [
        ...messagesFor(2).messages,
        { id: 99, authorName: "Me Myself", authorRole: "admin", content: "Here is the answer", createdAt: "2026-12-11T12:00:00.000Z" },
      ],
    });
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "  Here is the answer  ");
    await user.click(screen.getByRole("button", { name: "Send reply" }));
    expect(replyToThread).toHaveBeenCalledWith({ threadId: 2, content: "Here is the answer" });
    expect(await screen.findByText("Here is the answer")).toBeInTheDocument();
    expect(screen.getByText("Reply sent.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue("");
    await vi.waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "qa"] }));
    const row = tableRow("Prayer watch timing");
    expect(within(row).getByText("answered")).toBeInTheDocument();
    expect(within(row).getByText("You")).toBeInTheDocument();
    expect(tab("Answered")).toHaveTextContent("Answered2");
    expect(tab("Open")).toHaveTextContent("Open1");
  });

  test("on the Open tab a replied thread leaves the list and the next is selected", async () => {
    replyToThread.mockResolvedValue({ success: true });
    const { user } = setup();
    await screen.findByText("Question body 1");
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Answer");
    await user.click(screen.getByRole("button", { name: "Send reply" }));
    await vi.waitFor(() => expect(tableSubjects()).toEqual(["Prayer watch timing"]));
    expect(tableRow("Prayer watch timing")).toHaveAttribute("aria-selected", "true");
  });

  test("a reply error shows and keeps the text", async () => {
    replyToThread.mockResolvedValue({ error: "Couldn't send that." });
    const { user, invalidate } = setup();
    await screen.findByText("Question body 1");
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Hi");
    await user.click(screen.getByRole("button", { name: "Send reply" }));
    expect(await screen.findByText("Couldn't send that.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue("Hi");
    expect(tab("Open")).toHaveTextContent("Open2");
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("a failed reload after replying shows its error", async () => {
    replyToThread.mockResolvedValue({ success: true });
    const { user, invalidate } = setup();
    await user.click(tab("All"));
    await screen.findByText("Question body 1");
    fetchThreadMessages.mockResolvedValue({ error: "Couldn't load messages.", messages: [] });
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Hi");
    await user.click(screen.getByRole("button", { name: "Send reply" }));
    expect(await screen.findByText("Couldn't load messages.")).toBeInTheDocument();
    expect(screen.getByText("Question body 1")).toBeInTheDocument();
    expect(within(tableRow("Grace question")).getByText("answered")).toBeInTheDocument();
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("selecting another thread clears the reply and feedback", async () => {
    replyToThread.mockResolvedValue({ error: "Nope" });
    const { user } = setup();
    await screen.findByText("Question body 1");
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Draft");
    await user.click(screen.getByRole("button", { name: "Send reply" }));
    await screen.findByText("Nope");
    await user.click(tableRow("Prayer watch timing"));
    expect(screen.queryByText("Nope")).not.toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue("");
  });
});

describe("QaInboxClient: closing and reopening", () => {
  test("closing marks the thread closed and refreshes the cache", async () => {
    const { user, invalidate } = setup();
    await screen.findByText("Question body 1");
    await user.click(screen.getByRole("button", { name: "Close thread" }));
    expect(closeQaThread).toHaveBeenCalledWith(1);
    await vi.waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "qa"] }));
    expect(tab("Closed")).toHaveTextContent("Closed2");
    expect(tab("Open")).toHaveTextContent("Open1");
    // Grace question left the Open tab, so Prayer watch timing is selected.
    expect(tableRow("Prayer watch timing")).toHaveAttribute("aria-selected", "true");
  });

  test("a closed thread offers Reopen instead of the reply box, and reopening moves it back", async () => {
    const { user, invalidate } = setup();
    await user.click(tab("Closed"));
    await screen.findByText("Question body 4");
    expect(screen.getByText("This thread is closed. Reopen it to continue the conversation.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Reply" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Close thread" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reopen thread" }));
    expect(reopenQaThread).toHaveBeenCalledWith(4);
    await vi.waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "qa"] }));
    expect(tab("Open")).toHaveTextContent("Open3");
    expect(screen.getByText("No threads match this inbox view")).toBeInTheDocument();
  });

  test("on the All tab, close and reopen show their feedback in place", async () => {
    const { user } = setup();
    await user.click(tab("All"));
    await screen.findByText("Question body 1");
    await user.type(screen.getByRole("textbox", { name: "Reply" }), "Draft");
    await user.click(screen.getByRole("button", { name: "Close thread" }));
    expect(await screen.findByText("Thread closed.")).toBeInTheDocument();
    expect(within(tableRow("Grace question")).getByText("closed")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reopen thread" }));
    expect(await screen.findByText("Thread reopened.")).toBeInTheDocument();
    expect(within(tableRow("Grace question")).getByText("open")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Reply" })).toHaveValue("");
  });
});

describe("QaInboxClient: assignment", () => {
  test("admins pick a staff member; Save is disabled until the choice changes", async () => {
    updateQaThreadAssignment.mockResolvedValue({ success: true });
    const { user, invalidate } = setup();
    await screen.findByText("Question body 1");
    const picker = screen.getByRole("combobox", { name: "Assign to" });
    expect(within(picker).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Unassigned",
      "Me Myself",
      "Tolu Staff",
    ]);
    expect(picker).toHaveValue("staff-me");
    const save = screen.getByRole("button", { name: "Save assignment" });
    expect(save).toBeDisabled();
    await user.selectOptions(picker, "staff-other");
    expect(save).toBeEnabled();
    await user.click(save);
    expect(updateQaThreadAssignment).toHaveBeenCalledWith(1, "staff-other");
    await vi.waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "qa"] }));
    expect(within(detail()).getAllByText("Tolu Staff")[0]).toBeInTheDocument();
    expect(within(tableRow("Grace question")).getByText("Tolu Staff")).toBeInTheDocument();
    expect(save).toBeDisabled();
  });

  test("admins can unassign by choosing Unassigned", async () => {
    updateQaThreadAssignment.mockResolvedValue({ success: true });
    const { user } = setup();
    await screen.findByText("Question body 1");
    await user.selectOptions(screen.getByRole("combobox", { name: "Assign to" }), "");
    await user.click(screen.getByRole("button", { name: "Save assignment" }));
    expect(updateQaThreadAssignment).toHaveBeenCalledWith(1, null);
    await vi.waitFor(() =>
      expect(within(tableRow("Grace question")).getByText("Unassigned")).toBeInTheDocument(),
    );
  });

  test("an assignment error shows and leaves the thread as it was", async () => {
    updateQaThreadAssignment.mockResolvedValue({ error: "Only admins can do that." });
    const { user, invalidate } = setup();
    await screen.findByText("Question body 1");
    await user.selectOptions(screen.getByRole("combobox", { name: "Assign to" }), "staff-other");
    await user.click(screen.getByRole("button", { name: "Save assignment" }));
    expect(await screen.findByText("Only admins can do that.")).toBeInTheDocument();
    expect(within(tableRow("Grace question")).getByText("You")).toBeInTheDocument();
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("the picker resets to the thread's assignee when the selection changes", async () => {
    const { user } = setup();
    await screen.findByText("Question body 1");
    const picker = () => screen.getByRole("combobox", { name: "Assign to" });
    await user.selectOptions(picker(), "");
    expect(picker()).toHaveValue("");
    await user.click(tableRow("Prayer watch timing"));
    expect(picker()).toHaveValue("staff-other");
    await user.click(tableRow("Grace question"));
    expect(picker()).toHaveValue("staff-me");
  });

  test("instructors see Unassign on their own thread and Assign to me on others", async () => {
    updateQaThreadAssignment.mockResolvedValue({ success: true });
    const { user } = setup({ currentStaffRole: "instructor" });
    await screen.findByText("Question body 1");
    expect(screen.queryByRole("combobox", { name: "Assign to" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Unassign" }));
    expect(updateQaThreadAssignment).toHaveBeenCalledWith(1, null);
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Assign to me" })).toBeInTheDocument());
    await user.click(screen.getByRole("button", { name: "Assign to me" }));
    expect(updateQaThreadAssignment).toHaveBeenLastCalledWith(1, "staff-me");
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Unassign" })).toBeInTheDocument());
  });

  test("actions are disabled while one is pending", async () => {
    let resolve!: (value: unknown) => void;
    closeQaThread.mockReturnValue(new Promise((r) => (resolve = r)));
    const { user } = setup({ currentStaffRole: "instructor" });
    await screen.findByText("Question body 1");
    await user.click(screen.getByRole("button", { name: "Close thread" }));
    expect(screen.getByRole("button", { name: "Close thread" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Unassign" })).toBeDisabled();
    resolve(undefined);
    await vi.waitFor(() => expect(tab("Closed")).toHaveTextContent("Closed2"));
  });
});
