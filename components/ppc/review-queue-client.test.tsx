// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const actions = vi.hoisted(() => ({
  approveWrittenSubmission: vi.fn(),
  requestSubmissionRevision: vi.fn(),
  updateSubmissionAssignment: vi.fn(),
}));
vi.mock("@/app/ppc/_actions/submission-actions", () => ({
  approveWrittenSubmission: (id: number) => actions.approveWrittenSubmission(id),
  requestSubmissionRevision: (id: number, note: string) =>
    actions.requestSubmissionRevision(id, note),
  updateSubmissionAssignment: (id: number, to: string | null) =>
    actions.updateSubmissionAssignment(id, to),
}));

import { ReviewQueueClient } from "@/components/ppc/review-queue-client";

type Props = ComponentProps<typeof ReviewQueueClient>;
type Submission = Props["submissions"][number];

const submission = (
  overrides: Partial<Submission> & Pick<Submission, "id" | "studentName">,
): Submission => ({
  userId: `student-${overrides.id}`,
  lessonId: 10,
  content: "My written answer",
  status: "pending_review",
  assignedToId: null,
  reviewerNote: null,
  submittedAt: "2026-12-10T12:00:00.000Z",
  reviewedAt: null,
  studentEmail: "ada@example.com",
  lessonTitle: "Foundations of faith",
  lessonNumber: 3,
  levelId: 1,
  responsePrompt: "<p>Explain <strong>grace</strong>.</p>",
  responseMarkingGuide: "<p>Look for <em>unmerited favour</em>.</p>",
  ...overrides,
});

const SUBMISSIONS: Submission[] = [
  submission({ id: 1, studentName: "Ada Obi", assignedToId: "staff-me" }),
  submission({
    id: 2,
    studentName: "Bola Ade",
    studentEmail: "bola@example.com",
    lessonTitle: "Watching in prayer",
    lessonNumber: 7,
    levelId: 2,
    assignedToId: "staff-other",
    content: "Prayer is how we keep watch",
  }),
  submission({
    id: 3,
    studentName: "Chidi Eze",
    status: "approved",
    reviewedAt: "2026-12-11T12:00:00.000Z",
    submittedAt: "2026-11-02T12:00:00.000Z",
  }),
  submission({
    id: 4,
    studentName: "Dayo Fola",
    status: "needs_revision",
    levelId: 3,
    submittedAt: null,
    reviewerNote: "Please expand on the second point",
  }),
];

const STAFF = [
  { id: "staff-me", name: "Me Myself", email: "me@example.com" },
  { id: "staff-other", name: "Tolu Staff", email: "tolu@example.com" },
];

function setup(props: Partial<Props> = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidate = vi.spyOn(queryClient, "invalidateQueries");
  const allProps: Props = {
    submissions: SUBMISSIONS,
    currentStaffId: "staff-me",
    currentStaffRole: "admin",
    staffOptions: STAFF,
    ...props,
  };
  const view = render(
    <QueryClientProvider client={queryClient}>
      <ReviewQueueClient {...allProps} />
    </QueryClientProvider>,
  );
  const rerender = (next: Partial<Props>) =>
    view.rerender(
      <QueryClientProvider client={queryClient}>
        <ReviewQueueClient {...allProps} {...next} />
      </QueryClientProvider>,
    );
  return { ...view, invalidate, rerender, user: userEvent.setup() };
}

const table = () => screen.getByRole("table");
const tableRow = (name: string) => within(table()).getByText(name).closest("tr")!;
const tableStudents = () =>
  within(table())
    .queryAllByRole("row")
    .slice(1)
    .map((row) => row.querySelector("td span")?.textContent);
const detail = () =>
  screen.getByText("Assignment", { selector: "p" }).closest(".grid.gap-3") as HTMLElement;
const tab = (label: string) =>
  screen.getByRole("button", { name: new RegExp(`^${label}\\s*\\d+$`) });
const approve = () => screen.getByRole("button", { name: "Approve" });
const requestRevision = () => screen.getByRole("button", { name: "Request revision" });
const revisionNote = () => screen.getByRole("textbox", { name: "Revision note" });
const search = () => screen.getByPlaceholderText("Search by student, lesson, or response");

beforeEach(() => {
  for (const fn of Object.values(actions)) fn.mockReset();
});

describe("ReviewQueueClient: markup", () => {
  test("renders the pending submission for an admin unchanged", () => {
    const { container } = setup();
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("renders a reviewed submission for an instructor unchanged", async () => {
    const { container, user } = setup({ currentStaffRole: "instructor" });
    await user.click(tab("Needs revision"));
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("renders a submission missing its prompt, guide and response unchanged", () => {
    const { container } = setup({
      submissions: [
        submission({
          id: 7,
          studentName: "Efe Gbenga",
          content: "   ",
          responsePrompt: null,
          responseMarkingGuide: null,
        }),
      ],
    });
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("renders the empty queue unchanged", () => {
    const { container } = setup({ submissions: [] });
    expect(container.innerHTML).toMatchSnapshot();
  });
});

describe("ReviewQueueClient: list and filters", () => {
  test("tabs show counts and All is the default", () => {
    setup();
    expect(tab("All")).toHaveTextContent("All4");
    expect(tab("Pending")).toHaveTextContent("Pending2");
    expect(tab("Approved")).toHaveTextContent("Approved1");
    expect(tab("Needs revision")).toHaveTextContent("Needs revision1");
    expect(tab("All").querySelector("span")).toHaveClass("bg-[var(--color-brand-blue)]");
    expect(tab("Pending").querySelector("span")).toHaveClass("bg-zinc-100");
    expect(tableStudents()).toEqual(["Ada Obi", "Bola Ade", "Chidi Eze", "Dayo Fola"]);
  });

  test("switching tabs filters by status", async () => {
    const { user } = setup();
    await user.click(tab("Pending"));
    expect(tableStudents()).toEqual(["Ada Obi", "Bola Ade"]);
    await user.click(tab("Approved"));
    expect(tableStudents()).toEqual(["Chidi Eze"]);
    expect(tab("Approved").querySelector("span")).toHaveClass("bg-[var(--color-brand-blue)]");
  });

  test("rows show student, level, lesson, status badge, assignee and date", () => {
    setup();
    const row = tableRow("Bola Ade");
    expect(within(row).getByText("L2")).toHaveClass("bg-[var(--color-brand-blue)]");
    expect(within(row).getByText("L7 · Watching in prayer")).toBeInTheDocument();
    expect(within(row).getByText("pending review")).toHaveClass("bg-zinc-100");
    expect(within(row).getByText("Tolu Staff")).toBeInTheDocument();
    expect(within(row).getByText("Dec 10")).toBeInTheDocument();
    expect(within(tableRow("Ada Obi")).getByText("You")).toBeInTheDocument();
  });

  test("badge variants, missing dates and unassigned read as before", () => {
    setup();
    expect(within(tableRow("Chidi Eze")).getByText("approved")).toHaveClass(
      "bg-[var(--color-community-mint-soft)]",
    );
    expect(within(tableRow("Chidi Eze")).getByText("Nov 2")).toBeInTheDocument();
    expect(within(tableRow("Chidi Eze")).getByText("Unassigned")).toBeInTheDocument();
    expect(within(tableRow("Dayo Fola")).getByText("needs revision")).toHaveClass("bg-amber-50");
    expect(within(tableRow("Dayo Fola")).getByText("No date")).toBeInTheDocument();
  });

  test("an assignee not in the staff list reads Assigned", () => {
    setup({ submissions: [submission({ id: 9, studentName: "Mystery", assignedToId: "gone" })] });
    expect(within(tableRow("Mystery")).getByText("Assigned")).toBeInTheDocument();
  });

  test("search matches student, email, lesson title, lesson number and response", async () => {
    const { user } = setup();
    await user.type(search(), "bola");
    expect(tableStudents()).toEqual(["Bola Ade"]);
    await user.clear(search());
    await user.type(search(), "l7");
    expect(tableStudents()).toEqual(["Bola Ade"]);
    await user.clear(search());
    await user.type(search(), "keep watch");
    expect(tableStudents()).toEqual(["Bola Ade"]);
    await user.clear(search());
    await user.type(search(), "prayer");
    expect(tableStudents()).toEqual(["Bola Ade"]);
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
    await user.selectOptions(level, "3");
    expect(tableStudents()).toEqual(["Dayo Fola"]);
  });

  test("assignment filter narrows to mine or unassigned", async () => {
    const { user } = setup();
    const scope = screen.getByRole("combobox", { name: "Filter by assignment" });
    await user.selectOptions(scope, "mine");
    expect(tableStudents()).toEqual(["Ada Obi"]);
    await user.selectOptions(scope, "unassigned");
    expect(tableStudents()).toEqual(["Chidi Eze", "Dayo Fola"]);
  });

  test("with nothing to show it says so, with no table or detail", async () => {
    const { user } = setup();
    await user.type(search(), "nobody at all");
    expect(screen.getByText("No submissions match this queue view")).toBeInTheDocument();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText("Select a submission to review")).not.toBeInTheDocument();
  });

  test("fresh submissions from the server replace the local list", () => {
    const { rerender } = setup();
    rerender({ submissions: [submission({ id: 5, studentName: "Brand New" })] });
    expect(tableStudents()).toEqual(["Brand New"]);
    expect(tab("All")).toHaveTextContent("All1");
    expect(tableRow("Brand New")).toHaveAttribute("aria-selected", "true");
  });
});

describe("ReviewQueueClient: selecting a submission", () => {
  test("selects the first visible submission and shows its detail", () => {
    setup();
    expect(tableRow("Ada Obi")).toHaveAttribute("aria-selected", "true");
    expect(tableRow("Ada Obi")).toHaveClass("bg-zinc-50");
    expect(tableRow("Bola Ade")).toHaveAttribute("aria-selected", "false");
    expect(within(detail()).getByText("Ada Obi")).toHaveClass("text-sm");
    expect(
      within(detail()).getByText((_, el) =>
        el?.tagName === "P" && el.textContent === "ada@example.com · L3: Foundations of faith",
      ),
    ).toBeInTheDocument();
    expect(within(detail()).getByRole("link", { name: "Open student record" })).toHaveAttribute(
      "href",
      "/admin/students/student-1",
    );
    expect(within(detail()).getByText("Submitted 10/12/2026")).toBeInTheDocument();
    expect(within(detail()).queryByText(/^Reviewed/)).not.toBeInTheDocument();
  });

  test("clicking a row selects it", async () => {
    const { user } = setup();
    await user.click(tableRow("Bola Ade"));
    expect(tableRow("Bola Ade")).toHaveAttribute("aria-selected", "true");
    expect(tableRow("Ada Obi")).toHaveAttribute("aria-selected", "false");
    expect(within(detail()).getByText("Prayer is how we keep watch")).toBeInTheDocument();
  });

  test("Enter and Space on a row select it; other keys do not", async () => {
    const { user } = setup();
    tableRow("Bola Ade").focus();
    await user.keyboard("a");
    expect(tableRow("Bola Ade")).toHaveAttribute("aria-selected", "false");
    await user.keyboard("{Enter}");
    expect(tableRow("Bola Ade")).toHaveAttribute("aria-selected", "true");
    tableRow("Chidi Eze").focus();
    await user.keyboard(" ");
    expect(tableRow("Chidi Eze")).toHaveAttribute("aria-selected", "true");
    expect(tableRow("Chidi Eze")).toHaveAttribute("tabindex", "0");
  });

  test("the phone list's buttons select too and mark the selection", async () => {
    const { user } = setup();
    const phoneButtons = screen
      .getAllByRole("button")
      .filter((button) => button.closest(".md\\:hidden"));
    expect(phoneButtons).toHaveLength(4);
    expect(phoneButtons[0]).toHaveClass("border-zinc-400");
    expect(phoneButtons[1]).toHaveClass("border-zinc-200");
    expect(phoneButtons[1]).toHaveTextContent(
      "Bola AdeL2L7 · Watching in prayerSubmitted 10/12/2026Tolu Staffpending review",
    );
    expect(phoneButtons[3]).toHaveTextContent("Submitted No date");
    await user.click(phoneButtons[1]);
    expect(tableRow("Bola Ade")).toHaveAttribute("aria-selected", "true");
    expect(phoneButtons[1]).toHaveClass("border-zinc-400");
  });

  test("filtering the selected submission away moves the selection to the first visible", async () => {
    const { user } = setup();
    await user.type(search(), "bola");
    expect(tableRow("Bola Ade")).toHaveAttribute("aria-selected", "true");
    expect(within(detail()).getByText("Bola Ade")).toBeInTheDocument();
  });

  test("the prompt and marking guide render as sanitised HTML", () => {
    setup({
      submissions: [
        submission({
          id: 1,
          studentName: "Ada Obi",
          responsePrompt: '<p>Explain <strong>grace</strong>.</p><script>alert("x")</script>',
          responseMarkingGuide: '<p onclick="steal()">Look for <em>favour</em>.</p><iframe src="x"></iframe>',
        }),
      ],
    });
    const prompt = screen.getByText("Written prompt").nextElementSibling as HTMLElement;
    expect(prompt.innerHTML).toBe("<p>Explain <strong>grace</strong>.</p>");
    const guide = screen.getByText("Marking guide").nextElementSibling as HTMLElement;
    expect(guide.innerHTML).toBe("<p>Look for <em>favour</em>.</p>");
    expect(guide).toHaveClass("text-amber-900");
  });

  test("a submission ready to grade says so", () => {
    setup();
    expect(screen.getByText("Ready to grade")).toHaveClass("text-emerald-800");
    expect(
      screen.getByText("Prompt, marking guide, and student response are present."),
    ).toHaveClass("text-emerald-700");
    expect(screen.getByText("Student response").nextElementSibling).toHaveTextContent(
      "My written answer",
    );
  });

  test("missing prompt, guide and response are named and grading is blocked", async () => {
    const { user } = setup({
      submissions: [
        submission({
          id: 7,
          studentName: "Efe Gbenga",
          content: "  ",
          responsePrompt: null,
          responseMarkingGuide: "   ",
        }),
      ],
    });
    expect(screen.getByText("Written prompt is missing for this lesson.")).toBeInTheDocument();
    // A blank guide still renders its panel; only a null one says it's missing.
    expect(screen.getByText("Marking guide")).toBeInTheDocument();
    expect(screen.getByText("No response content.")).toBeInTheDocument();
    expect(screen.getByText("Needs setup before grading")).toHaveClass("text-amber-800");
    expect(screen.getByText("Missing prompt, marking guide, and response.")).toHaveClass(
      "text-amber-700",
    );
    const blocked = "Prompt, marking guide, and response are required before grading.";
    expect(approve()).toBeDisabled();
    expect(approve()).toHaveAttribute("title", blocked);
    await user.type(revisionNote(), "Fix it");
    expect(requestRevision()).toBeDisabled();
    expect(requestRevision()).toHaveAttribute("title", blocked);
  });

  test("a missing marking guide alone says so", () => {
    setup({
      submissions: [
        submission({ id: 7, studentName: "Efe Gbenga", responseMarkingGuide: null }),
      ],
    });
    expect(screen.getByText("Admin marking guide is missing for this lesson.")).toBeInTheDocument();
    expect(screen.getByText("Missing marking guide.")).toBeInTheDocument();
  });

  test("a reviewed submission shows its review date and note, without grading actions", async () => {
    const { user } = setup();
    await user.click(tableRow("Dayo Fola"));
    expect(within(detail()).getByText("Submitted No date")).toBeInTheDocument();
    expect(within(detail()).getByText("Please expand on the second point")).toHaveClass(
      "bg-amber-50",
    );
    expect(screen.getByText("Review completed")).toHaveClass("text-zinc-700");
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox", { name: "Revision note" })).not.toBeInTheDocument();
    await user.click(tableRow("Chidi Eze"));
    expect(within(detail()).getByText("Reviewed 11/12/2026")).toBeInTheDocument();
  });
});

describe("ReviewQueueClient: approving and requesting revision", () => {
  test("approving marks it approved and mine, then refreshes the cache", async () => {
    actions.approveWrittenSubmission.mockResolvedValue({ success: true });
    const { user, invalidate } = setup();
    await user.click(tableRow("Bola Ade"));
    expect(approve()).toBeEnabled();
    expect(approve()).not.toHaveAttribute("title");
    await user.click(approve());
    expect(actions.approveWrittenSubmission).toHaveBeenCalledWith(2);
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "review"] }),
    );
    const row = tableRow("Bola Ade");
    expect(within(row).getByText("approved")).toBeInTheDocument();
    expect(within(row).getByText("You")).toBeInTheDocument();
    expect(tab("Approved")).toHaveTextContent("Approved2");
    expect(tab("Pending")).toHaveTextContent("Pending1");
    expect(screen.getByText("Review completed")).toBeInTheDocument();
    expect(within(detail()).getByText(/^Reviewed \d{2}\/\d{2}\/\d{4}$/)).toBeInTheDocument();
  });

  test("on the Pending tab an approved submission leaves the list and the next is selected", async () => {
    actions.approveWrittenSubmission.mockResolvedValue({ success: true });
    const { user } = setup();
    await user.click(tab("Pending"));
    await user.click(approve());
    await vi.waitFor(() => expect(tableStudents()).toEqual(["Bola Ade"]));
    expect(tableRow("Bola Ade")).toHaveAttribute("aria-selected", "true");
  });

  test("an approval error shows at the top and leaves the submission as it was", async () => {
    actions.approveWrittenSubmission.mockResolvedValue({ error: "Couldn't approve that." });
    const { user, invalidate } = setup();
    await user.click(approve());
    const error = await screen.findByText("Couldn't approve that.");
    expect(error).toHaveClass("text-rose-700");
    expect(within(tableRow("Ada Obi")).getByText("pending review")).toBeInTheDocument();
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("Request revision is disabled until there is a note", async () => {
    const { user } = setup();
    expect(requestRevision()).toBeDisabled();
    expect(requestRevision()).not.toHaveAttribute("title");
    await user.type(revisionNote(), "   ");
    expect(requestRevision()).toBeDisabled();
    await user.type(revisionNote(), "More detail");
    expect(requestRevision()).toBeEnabled();
  });

  test("a revision request saves the trimmed note, clears it and refreshes the cache", async () => {
    actions.requestSubmissionRevision.mockResolvedValue({ success: true });
    const { user, invalidate } = setup();
    await user.click(tableRow("Bola Ade"));
    await user.type(revisionNote(), "  Say more about watching  ");
    await user.click(requestRevision());
    expect(actions.requestSubmissionRevision).toHaveBeenCalledWith(2, "Say more about watching");
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "review"] }),
    );
    const row = tableRow("Bola Ade");
    expect(within(row).getByText("needs revision")).toBeInTheDocument();
    expect(within(row).getByText("You")).toBeInTheDocument();
    expect(within(detail()).getByText("Say more about watching")).toBeInTheDocument();
    expect(tab("Needs revision")).toHaveTextContent("Needs revision2");
  });

  test("a revision error shows and keeps the note", async () => {
    actions.requestSubmissionRevision.mockResolvedValue({ error: "Couldn't save that." });
    const { user, invalidate } = setup();
    await user.type(revisionNote(), "Draft note");
    await user.click(requestRevision());
    expect(await screen.findByText("Couldn't save that.")).toBeInTheDocument();
    expect(revisionNote()).toHaveValue("Draft note");
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("revision notes are kept per submission", async () => {
    const { user } = setup();
    await user.type(revisionNote(), "For Ada");
    await user.click(tableRow("Bola Ade"));
    expect(revisionNote()).toHaveValue("");
    await user.type(revisionNote(), "For Bola");
    await user.click(tableRow("Ada Obi"));
    expect(revisionNote()).toHaveValue("For Ada");
  });

  test("a later success clears an earlier error", async () => {
    actions.approveWrittenSubmission
      .mockResolvedValueOnce({ error: "Try again." })
      .mockResolvedValueOnce({ success: true });
    const { user } = setup();
    await user.click(approve());
    await screen.findByText("Try again.");
    // The first save must settle before the button takes a second tap (slow CI runners).
    await vi.waitFor(() => expect(approve()).toBeEnabled(), { timeout: 3000 });
    await user.click(approve());
    await vi.waitFor(() => expect(screen.queryByText("Try again.")).not.toBeInTheDocument(), { timeout: 3000 });
  });

  test("actions are disabled while one is pending", async () => {
    let resolve!: (value: unknown) => void;
    actions.approveWrittenSubmission.mockReturnValue(new Promise((r) => (resolve = r)));
    const { user } = setup();
    await user.type(revisionNote(), "Note");
    await user.click(approve());
    expect(approve()).toBeDisabled();
    expect(requestRevision()).toBeDisabled();
    resolve({ success: true });
    await vi.waitFor(() => expect(tab("Approved")).toHaveTextContent("Approved2"));
  });
});

describe("ReviewQueueClient: assignment", () => {
  test("admins pick a staff member; Save is disabled until the choice changes", async () => {
    actions.updateSubmissionAssignment.mockResolvedValue({ success: true });
    const { user, invalidate } = setup();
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
    expect(actions.updateSubmissionAssignment).toHaveBeenCalledWith(1, "staff-other");
    await vi.waitFor(() =>
      expect(invalidate).toHaveBeenCalledWith({ queryKey: ["admin", "review"] }),
    );
    expect(within(tableRow("Ada Obi")).getByText("Tolu Staff")).toBeInTheDocument();
    expect(within(detail()).getAllByText("Tolu Staff")[0]).toBeInTheDocument();
    expect(save).toBeDisabled();
  });

  test("admins can unassign by choosing Unassigned", async () => {
    actions.updateSubmissionAssignment.mockResolvedValue({ success: true });
    const { user } = setup();
    await user.selectOptions(screen.getByRole("combobox", { name: "Assign to" }), "");
    await user.click(screen.getByRole("button", { name: "Save assignment" }));
    expect(actions.updateSubmissionAssignment).toHaveBeenCalledWith(1, null);
    await vi.waitFor(() =>
      expect(within(tableRow("Ada Obi")).getByText("Unassigned")).toBeInTheDocument(),
    );
  });

  test("an assignment error shows and leaves the submission as it was", async () => {
    actions.updateSubmissionAssignment.mockResolvedValue({ error: "Only admins can do that." });
    const { user, invalidate } = setup();
    await user.selectOptions(screen.getByRole("combobox", { name: "Assign to" }), "staff-other");
    await user.click(screen.getByRole("button", { name: "Save assignment" }));
    expect(await screen.findByText("Only admins can do that.")).toBeInTheDocument();
    expect(within(tableRow("Ada Obi")).getByText("You")).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Assign to" })).toHaveValue("staff-other");
    expect(invalidate).not.toHaveBeenCalled();
  });

  test("the picker resets to the submission's assignee when the selection changes", async () => {
    const { user } = setup();
    const picker = () => screen.getByRole("combobox", { name: "Assign to" });
    await user.selectOptions(picker(), "");
    expect(picker()).toHaveValue("");
    await user.click(tableRow("Bola Ade"));
    expect(picker()).toHaveValue("staff-other");
    await user.click(tableRow("Ada Obi"));
    expect(picker()).toHaveValue("staff-me");
  });

  test("instructors see Unassign on their own submission and Assign to me on others", async () => {
    actions.updateSubmissionAssignment.mockResolvedValue({ success: true });
    const { user } = setup({ currentStaffRole: "instructor" });
    expect(screen.queryByRole("combobox", { name: "Assign to" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Unassign" }));
    expect(actions.updateSubmissionAssignment).toHaveBeenCalledWith(1, null);
    // The button appears before the first save finishes; on CI's slower runner it's still disabled then.
    await vi.waitFor(() =>
      expect(screen.getByRole("button", { name: "Assign to me" })).toBeEnabled(),
    );
    await user.click(screen.getByRole("button", { name: "Assign to me" }));
    await vi.waitFor(() =>
      expect(actions.updateSubmissionAssignment).toHaveBeenLastCalledWith(1, "staff-me"),
    );
    await vi.waitFor(() =>
      expect(screen.getByRole("button", { name: "Unassign" })).toBeInTheDocument(),
    );
  });

  test("assignment buttons are disabled while an action is pending", async () => {
    let resolve!: (value: unknown) => void;
    actions.updateSubmissionAssignment.mockReturnValue(new Promise((r) => (resolve = r)));
    const { user } = setup({ currentStaffRole: "instructor" });
    await user.click(screen.getByRole("button", { name: "Unassign" }));
    expect(screen.getByRole("button", { name: "Unassign" })).toBeDisabled();
    expect(approve()).toBeDisabled();
    resolve({ success: true });
    await vi.waitFor(() =>
      expect(screen.getByRole("button", { name: "Assign to me" })).toBeEnabled(),
    );
  });
});

describe("ReviewQueueClient: on a phone", () => {
  test("tapping a submission shows its detail alone, and Back returns to the queue", async () => {
    const scrollTo = vi.fn();
    vi.stubGlobal("scrollTo", scrollTo);
    setup();
    const detail = screen.getByRole("button", { name: "Back to the queue" }).parentElement as HTMLElement;
    const listWrap = detail.previousElementSibling as HTMLElement;
    // The first submission is chosen for the desktop pane, but a phone still starts on the list.
    expect(listWrap.getAttribute("class")).toBeNull();
    expect(detail.className).toContain("hidden lg:block");
    await userEvent.click(within(listWrap).getAllByRole("button")[0]!);
    expect(listWrap.className).toBe("hidden lg:grid");
    expect(detail.className).not.toContain("hidden");
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    await userEvent.click(within(detail).getByRole("button", { name: "Back to the queue" }));
    expect(listWrap.getAttribute("class")).toBeNull();
    expect(detail.className).toContain("hidden lg:block");
    vi.unstubAllGlobals();
  });
});

describe("ReviewQueueClient: a long queue", () => {
  const many = Array.from({ length: 120 }, (_, index) => submission({ id: index + 1, studentName: `Student ${index + 1}` }));

  test("shows 50 at a time, then the rest as asked", async () => {
    setup({ submissions: many });
    expect(tableStudents()).toHaveLength(50);
    await userEvent.click(screen.getByRole("button", { name: "Show 50 more · 70 left" }));
    expect(tableStudents()).toHaveLength(100);
    await userEvent.click(screen.getByRole("button", { name: "Show 20 more · 20 left" }));
    expect(tableStudents()).toHaveLength(120);
    expect(screen.queryByRole("button", { name: /more ·/ })).not.toBeInTheDocument();
  });

  test("search covers every submission and starts again at 50", async () => {
    setup({ submissions: many });
    await userEvent.click(screen.getByRole("button", { name: "Show 50 more · 70 left" }));
    await userEvent.type(search(), "Student 119");
    expect(tableStudents()).toEqual(["Student 119"]);
    await userEvent.clear(search());
    expect(tableStudents()).toHaveLength(50);
  });
});
