// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, test, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const actions = vi.hoisted(() => ({
  approveWrittenSubmission: vi.fn(),
  requestSubmissionRevision: vi.fn(),
  overrideStudentLevel: vi.fn(),
  resetStudentProgress: vi.fn(),
  overrideGraduation: vi.fn(),
}));
vi.mock("@/app/ppc/_actions/submission-actions", () => ({
  approveWrittenSubmission: actions.approveWrittenSubmission,
  requestSubmissionRevision: actions.requestSubmissionRevision,
}));
vi.mock("@/app/ppc/_actions/student-actions", () => ({
  overrideStudentLevel: actions.overrideStudentLevel,
  resetStudentProgress: actions.resetStudentProgress,
}));
vi.mock("@/app/ppc/_actions/graduation-actions", () => ({
  overrideGraduation: actions.overrideGraduation,
}));

import { StudentDetailClient } from "@/components/ppc/student-detail-client";

type Props = ComponentProps<typeof StudentDetailClient>;

const PROPS: Props = {
  student: {
    id: "student-1",
    name: "Ada Obi",
    email: "ada@example.com",
    role: "student",
    location: "Lagos",
    createdAt: "2026-10-05T10:00:00.000Z",
  },
  levelProgress: [
    {
      levelId: 1,
      lessons: [
        { id: 1, title: "Foundations of faith", lessonNumber: 1 },
        { id: 2, title: "Watching in prayer", lessonNumber: 2 },
      ],
      progress: [
        { lessonId: 1, audioListened: true, notesRead: true, quizPassed: true, writtenApproved: true },
      ],
      graduated: true,
    },
    {
      levelId: 2,
      lessons: [{ id: 3, title: "Doctrine of grace", lessonNumber: 1 }],
      progress: [],
      graduated: false,
    },
  ],
  submissions: [
    {
      id: 11,
      lessonId: 1,
      lessonTitle: "Foundations of faith",
      levelId: 1,
      content: "My written answer",
      status: "pending_review",
      reviewerNote: null,
      submittedAt: "2026-12-10T12:00:00.000Z",
    },
    {
      id: 12,
      lessonId: 2,
      lessonTitle: "Watching in prayer",
      levelId: 1,
      content: "Second answer",
      status: "needs_revision",
      reviewerNote: "Say more about the evening watch",
      submittedAt: "2026-12-09T12:00:00.000Z",
    },
    {
      id: 13,
      lessonId: 3,
      lessonTitle: "Doctrine of grace",
      levelId: 2,
      content: "Grace answer",
      status: "approved",
      reviewerNote: null,
      submittedAt: "2026-12-08T12:00:00.000Z",
    },
  ],
  threads: [
    { id: 21, subject: "Grace question", status: "open", lessonTitle: "Doctrine of grace" },
    { id: 22, subject: "Answered one", status: "answered", lessonTitle: "Foundations of faith" },
  ],
  isAdmin: true,
};

function setup(props: Partial<Props> = {}) {
  const view = render(<StudentDetailClient {...PROPS} {...props} />);
  return { ...view, user: userEvent.setup() };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => (resolve = r));
  return { promise, resolve };
}

const tab = (level: number) => screen.getByRole("button", { name: `L${level}` });
const submissions = () => screen.getByText("Written submissions").parentElement!;
const submissionToggle = (title: string) =>
  within(submissions()).getByText(title).closest("button")!;

beforeEach(() => {
  refresh.mockReset();
  for (const fn of Object.values(actions)) fn.mockReset();
});

describe("StudentDetailClient: layout", () => {
  test("renders the admin view unchanged", () => {
    const { container } = setup();
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("renders an expanded submission on level 2 unchanged", async () => {
    const { container, user } = setup();
    await user.click(tab(2));
    await user.click(submissionToggle("Doctrine of grace"));
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("renders the instructor view with nothing to show unchanged", async () => {
    const { container, user } = setup({ isAdmin: false, threads: [], student: { ...PROPS.student, location: null } });
    await user.click(tab(4));
    expect(container.innerHTML).toMatchSnapshot();
  });

  test("the header shows the student and when they joined", () => {
    setup();
    expect(screen.getByText("Ada Obi")).toBeInTheDocument();
    expect(screen.getByText("ada@example.com")).toBeInTheDocument();
    expect(screen.getByText("· Lagos")).toBeInTheDocument();
    expect(screen.getByText("· Joined 05/10/2026")).toBeInTheDocument();
  });

  test("level tabs scroll on phones and mark graduated levels", () => {
    setup();
    const row = tab(1).parentElement!;
    expect(row).toHaveClass("overflow-x-auto");
    for (const level of [1, 2, 3, 4, 5]) {
      expect(tab(level)).toHaveClass("shrink-0", "whitespace-nowrap");
    }
    expect(tab(1).querySelector("svg")).not.toBeNull();
    expect(tab(2).querySelector("svg")).toBeNull();
    expect(tab(1)).toHaveClass("border-[var(--color-brand-blue)]");
    expect(tab(2)).toHaveClass("border-transparent");
  });

  test("switching levels shows that level's lessons and submissions", async () => {
    const { user } = setup();
    expect(screen.getByText("Lesson progress")).toBeInTheDocument();
    expect(within(submissions()).getAllByRole("button")).toHaveLength(2);
    await user.click(tab(2));
    expect(tab(2)).toHaveClass("border-[var(--color-brand-blue)]");
    expect(screen.getAllByText("Doctrine of grace").length).toBeGreaterThan(0);
    expect(within(submissions()).getAllByRole("button")).toHaveLength(1);
    await user.click(tab(3));
    expect(screen.queryByText("Lesson progress")).not.toBeInTheDocument();
    expect(screen.queryByText("Written submissions")).not.toBeInTheDocument();
  });

  test("Q&A threads list with their status", () => {
    setup();
    expect(screen.getByText("Q&A threads")).toBeInTheDocument();
    expect(screen.getByText("Grace question")).toBeInTheDocument();
    expect(screen.getByText("open")).toHaveClass("bg-amber-50");
    expect(screen.getByText("answered")).toHaveClass("bg-zinc-100");
  });

  test("instructors see no admin controls", () => {
    setup({ isAdmin: false });
    expect(screen.queryByText("Admin controls")).not.toBeInTheDocument();
  });
});

describe("StudentDetailClient: reviewing submissions", () => {
  test("a submission opens and closes, showing its reviewer note", async () => {
    const { user } = setup();
    expect(screen.queryByText("Second answer")).not.toBeInTheDocument();
    await user.click(submissionToggle("Watching in prayer"));
    expect(screen.getByText("Second answer")).toBeInTheDocument();
    expect(screen.getByText("Reviewer note: Say more about the evening watch")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Approve" })).not.toBeInTheDocument();
    await user.click(submissionToggle("Foundations of faith"));
    expect(screen.queryByText("Second answer")).not.toBeInTheDocument();
    expect(screen.getByText("My written answer")).toBeInTheDocument();
    await user.click(submissionToggle("Foundations of faith"));
    expect(screen.queryByText("My written answer")).not.toBeInTheDocument();
  });

  test("approving shows it's saving, then refreshes", async () => {
    const save = deferred<{ error?: string }>();
    actions.approveWrittenSubmission.mockReturnValue(save.promise);
    const { user } = setup();
    await user.click(submissionToggle("Foundations of faith"));
    await user.click(screen.getByRole("button", { name: "Approve" }));
    expect(actions.approveWrittenSubmission).toHaveBeenCalledWith(11);
    expect(await screen.findByRole("button", { name: "…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Set" })).toBeDisabled();
    save.resolve({});
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Approve" })).toBeEnabled());
  });

  test("a failed approval shows the error and doesn't refresh", async () => {
    actions.approveWrittenSubmission.mockResolvedValue({ error: "Couldn't approve that." });
    const { user } = setup();
    await user.click(submissionToggle("Foundations of faith"));
    await user.click(screen.getByRole("button", { name: "Approve" }));
    expect(await screen.findByText("Couldn't approve that.")).toHaveClass("text-rose-700");
    expect(refresh).not.toHaveBeenCalled();
  });

  test("requesting a revision needs a note, sends it and clears it", async () => {
    actions.requestSubmissionRevision.mockResolvedValue({});
    const { user } = setup();
    await user.click(submissionToggle("Foundations of faith"));
    const request = screen.getByRole("button", { name: "Request revision" });
    expect(request).toBeDisabled();
    const note = screen.getByRole("textbox", { name: "Revision note" });
    await user.type(note, "   ");
    expect(request).toBeDisabled();
    await user.clear(note);
    await user.type(note, " Add a scripture ");
    expect(request).toBeEnabled();
    await user.click(request);
    expect(actions.requestSubmissionRevision).toHaveBeenCalledWith(11, "Add a scripture");
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    await vi.waitFor(() => expect(note).toHaveValue(""));
  });

  test("a failed revision request keeps the note and shows the error, cleared by the next success", async () => {
    actions.requestSubmissionRevision.mockResolvedValueOnce({ error: "Couldn't send that." });
    actions.requestSubmissionRevision.mockResolvedValueOnce({});
    const { user } = setup();
    await user.click(submissionToggle("Foundations of faith"));
    const note = screen.getByRole("textbox", { name: "Revision note" });
    await user.type(note, "Add a scripture");
    await user.click(screen.getByRole("button", { name: "Request revision" }));
    expect(await screen.findByText("Couldn't send that.")).toBeInTheDocument();
    expect(note).toHaveValue("Add a scripture");
    expect(refresh).not.toHaveBeenCalled();
    const request = screen.getByRole("button", { name: "Request revision" });
    await vi.waitFor(() => expect(request).toBeEnabled());
    await user.click(request);
    await vi.waitFor(() => expect(screen.queryByText("Couldn't send that.")).not.toBeInTheDocument());
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });
});

describe("StudentDetailClient: admin controls", () => {
  test("overriding the level sends the chosen level", async () => {
    actions.overrideStudentLevel.mockResolvedValue(undefined);
    const { user } = setup();
    await user.selectOptions(screen.getByRole("combobox", { name: "Override level" }), "3");
    await user.click(screen.getByRole("button", { name: "Set" }));
    expect(actions.overrideStudentLevel).toHaveBeenCalledWith("student-1", 3);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("resetting progress asks for confirmation and can be cancelled", async () => {
    actions.resetStudentProgress.mockResolvedValue(undefined);
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Reset progress" }));
    expect(screen.getByText("This is irreversible.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("This is irreversible.")).not.toBeInTheDocument();
    expect(actions.resetStudentProgress).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Reset progress" }));
    await user.click(screen.getByRole("button", { name: "Confirm reset" }));
    expect(actions.resetStudentProgress).toHaveBeenCalledWith("student-1");
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(await screen.findByRole("button", { name: "Reset progress" })).toBeInTheDocument();
  });

  test("the confirm button is disabled while the reset saves", async () => {
    const save = deferred<undefined>();
    actions.resetStudentProgress.mockReturnValue(save.promise);
    const { user } = setup();
    await user.click(screen.getByRole("button", { name: "Reset progress" }));
    await user.click(screen.getByRole("button", { name: "Confirm reset" }));
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Confirm reset" })).toBeDisabled());
    expect(screen.getByRole("button", { name: "Cancel" })).toBeEnabled();
    save.resolve(undefined);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("graduation override follows the active level", async () => {
    actions.overrideGraduation.mockResolvedValue(undefined);
    const { user } = setup();
    expect(screen.getByText("Already graduated")).toBeInTheDocument();
    await user.click(tab(2));
    expect(screen.queryByText("Already graduated")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Graduate L2 (override)" }));
    expect(actions.overrideGraduation).toHaveBeenCalledWith("student-1", 2);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });
});
