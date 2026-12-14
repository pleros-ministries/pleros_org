// @vitest-environment happy-dom
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh, push: vi.fn() }) }));

const actions = vi.hoisted(() => ({
  updateLessonContent: vi.fn(),
  createNewLevel: vi.fn(),
  updateLevelContent: vi.fn(),
  publishLessonAction: vi.fn(),
  unpublishLessonAction: vi.fn(),
  createNewLesson: vi.fn(),
  removeLevelAction: vi.fn(),
  removeLessonAction: vi.fn(),
  addQuizQuestion: vi.fn(),
  editQuizQuestion: vi.fn(),
  removeQuizQuestion: vi.fn(),
  reorderQuizQuestion: vi.fn(),
}));
vi.mock("@/app/ppc/_actions/content-actions", () => actions);

// A stand-in for UploadThing's hook: `isUploading` is real React state, and
// each test decides what an upload resolves to through `upload.startUpload`.
const upload = vi.hoisted(() => ({
  startUpload: vi.fn(),
  onUploadProgress: undefined as undefined | ((progress: number) => void),
}));
vi.mock("@/lib/upload/uploadthing-client", async () => {
  const React = await import("react");
  return {
    useUploadThing: (
      _endpoint: string,
      options: { onUploadProgress?: (progress: number) => void },
    ) => {
      const [isUploading, setIsUploading] = React.useState(false);
      upload.onUploadProgress = options.onUploadProgress;
      return {
        isUploading,
        startUpload: async (files: File[]) => {
          setIsUploading(true);
          try {
            return await upload.startUpload(files);
          } finally {
            setIsUploading(false);
          }
        },
      };
    },
  };
});

import { ContentCmsClient } from "./content-cms-client";

type Props = Parameters<typeof ContentCmsClient>[0];
type Level = Props["levels"][number];
type Lesson = Level["lessons"][number];
type Question = Props["initialQuestions"][number][number];

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function lesson(overrides: Partial<Lesson> & Pick<Lesson, "id" | "lessonNumber" | "title">): Lesson {
  return {
    status: "draft",
    audioUrl: null,
    audioUploadKey: null,
    audioFileName: null,
    audioFileSize: null,
    audioUploadedAt: null,
    notesContent: null,
    responsePrompt: null,
    responseMarkingGuide: null,
    ...overrides,
  };
}

const PUBLISHED = lesson({
  id: 11,
  lessonNumber: 1,
  title: "Knowing God",
  status: "published",
  audioUrl: "https://cdn.example.com/audio/knowing-god.mp3",
  audioUploadKey: "key-11",
  audioFileName: "knowing-god.mp3",
  audioFileSize: 2_400_000,
  audioUploadedAt: "2026-11-01T10:00:00.000Z",
  notesContent: "<p>Who God is</p>",
  responsePrompt: "What did you learn about God?",
  responseMarkingGuide: "Look for a personal answer.",
});
const INCOMPLETE = lesson({ id: 12, lessonNumber: 2, title: "Prayer" });
const READY_DRAFT = lesson({
  id: 13,
  lessonNumber: 3,
  title: "Faith",
  audioUrl: "https://example.org/faith.mp3",
  notesContent: "Faith notes",
  responsePrompt: "Describe faith.",
  responseMarkingGuide: "Mentions trust.",
});

function makeLevels(): Level[] {
  return [
    {
      id: 1,
      title: "Foundations",
      description: "Start here",
      sortOrder: 1,
      lessons: [PUBLISHED, INCOMPLETE, READY_DRAFT],
      publishedCount: 1,
      draftCount: 2,
      totalLessons: 3,
    },
    {
      id: 2,
      title: "Empty level",
      description: null,
      sortOrder: 2,
      lessons: [],
      publishedCount: 0,
      draftCount: 0,
      totalLessons: 0,
    },
  ];
}

function question(overrides: Partial<Question> & Pick<Question, "id" | "lessonId">): Question {
  return {
    questionType: "multiple_choice",
    questionText: "Who made the world?",
    options: ["God", "Chance"],
    correctAnswer: "God",
    sortOrder: 1,
    ...overrides,
  };
}

function makeQuestions(): Props["initialQuestions"] {
  return {
    11: [
      question({ id: 101, lessonId: 11 }),
      question({
        id: 102,
        lessonId: 11,
        questionType: "short_text",
        questionText: "Say the closing word",
        options: null,
        correctAnswer: "Amen",
        sortOrder: 2,
      }),
    ],
    12: [],
    13: [question({ id: 103, lessonId: 13, questionText: "What is faith?", options: ["Trust", "Doubt"], correctAnswer: "Trust" })],
  };
}

function renderCms(props: Partial<Props> = {}) {
  return render(
    <ContentCmsClient levels={props.levels ?? makeLevels()} initialQuestions={props.initialQuestions ?? makeQuestions()} />,
  );
}

function markup(container: HTMLElement) {
  // React's generated ids change with render order; keep the snapshot stable.
  return container.innerHTML.replace(/_r_[0-9a-z]+_|«r[0-9a-z]+»|:r[0-9a-z]+:/g, "«id»");
}

const levelPanel = () => screen.getByText("Level details").parentElement!.parentElement!;
const createLevelPanel = () => screen.getByText(/^Create level \d+$/).parentElement!.parentElement!;
const createLessonPanel = () => screen.getByText(/^Create lesson \d+$/).parentElement!.parentElement!;
const lessonPanel = () => screen.getByText("Lesson details").parentElement!.parentElement!.parentElement!;
const quizPanel = () => screen.getByText(/configured$/).parentElement!.parentElement!.parentElement!;
const sidebar = (container: HTMLElement) => container.querySelector("aside")!;
const lessonButton = (title: string) => screen.getByRole("button", { name: new RegExp(`^\\d+ ?${title}`) });
const tab = (title: string) => screen.getByRole("button", { name: new RegExp(`^${title}\\s*\\d+\\s*/\\s*\\d+$`) });

beforeEach(() => {
  refresh.mockReset();
  for (const action of Object.values(actions)) action.mockReset();
  upload.startUpload.mockReset();
});

describe("ContentCmsClient: first view", () => {
  test("with no levels it opens the create-level form and says there is nothing to edit", ({ expect }) => {
    const { container } = renderCms({ levels: [], initialQuestions: {} });
    expect(screen.getByText("Create level 1")).toBeInTheDocument();
    expect(screen.getByText("Level")).toBeInTheDocument();
    expect(screen.getByText("0 lessons with 0 published")).toBeInTheDocument();
    expect(screen.getByText("No lessons yet for this level")).toBeInTheDocument();
    expect(screen.getByText("Select a lesson to edit")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "New lesson" })).toBeDisabled();
    expect(screen.queryByText("Level details")).not.toBeInTheDocument();
    expect(within(sidebar(container)).getByText("None selected")).toBeInTheDocument();
    expect(within(sidebar(container)).getByText("Select a lesson to manage its lifecycle.")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("with levels it shows the first level, its counts and the release summary", ({ expect }) => {
    const { container } = renderCms();
    expect(tab("Foundations")).toHaveTextContent("Foundations1/3");
    expect(tab("Empty level")).toHaveTextContent("Empty level0/0");
    expect(screen.getByText("3 lessons with 1 published")).toBeInTheDocument();
    expect(screen.getByText("1 published · 1 ready draft · 1 incomplete draft")).toBeInTheDocument();
    expect(screen.queryByText(/^Create level/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Create lesson/)).not.toBeInTheDocument();
    expect(lessonButton("Knowing God")).toHaveTextContent("2 questions · Published");
    expect(lessonButton("Prayer")).toHaveTextContent("0 questions · Incomplete draft");
    expect(lessonButton("Faith")).toHaveTextContent("1 questions · Ready to publish");
    const aside = within(sidebar(container));
    expect(aside.getByText("1/3 published")).toBeInTheDocument();
    expect(aside.getByText("1 ready · 1 incomplete")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("the first lesson is chosen but its fields start empty until it is picked", () => {
    renderCms();
    const panel = within(lessonPanel());
    expect(panel.getByText("Lesson 1")).toBeInTheDocument();
    expect(panel.getByLabelText("Title")).toHaveValue("");
    expect(panel.getByLabelText("Lesson number")).toHaveValue(1);
    expect(panel.getByText("Unsaved changes")).toBeInTheDocument();
  });

  test("a published lesson with gaps says so in the list", () => {
    const levels = makeLevels();
    levels[0]!.lessons[0] = { ...PUBLISHED, notesContent: null };
    renderCms({ levels });
    expect(lessonButton("Knowing God")).toHaveTextContent("Published with gaps");
  });

  test("fresh props from the server replace the local copies", () => {
    const { rerender } = renderCms();
    const levels = makeLevels();
    levels[0]!.title = "Foundations renamed";
    rerender(<ContentCmsClient levels={levels} initialQuestions={{ ...makeQuestions(), 11: [] }} />);
    expect(tab("Foundations renamed")).toBeInTheDocument();
    expect(within(levelPanel()).getByLabelText("Title")).toHaveValue("Foundations renamed");
    expect(lessonButton("Knowing God")).toHaveTextContent("0 questions");
  });
});

describe("ContentCmsClient: picking levels and lessons", () => {
  test("picking a lesson loads it into the editor", async ({ expect }) => {
    const { container } = renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    const panel = within(lessonPanel());
    expect(panel.getByLabelText("Title")).toHaveValue("Knowing God");
    expect(panel.getByLabelText("Audio URL")).toHaveValue("https://cdn.example.com/audio/knowing-god.mp3");
    expect(panel.getByLabelText("Notes")).toHaveValue("<p>Who God is</p>");
    expect(panel.getByLabelText("Written response prompt")).toHaveValue("What did you learn about God?");
    expect(panel.getByLabelText("Admin marking guide")).toHaveValue("Look for a personal answer.");
    expect(panel.queryByText("Unsaved changes")).not.toBeInTheDocument();
    expect(panel.getByText("knowing-god.mp3")).toBeInTheDocument();
    expect(panel.getByText("Uploaded file")).toBeInTheDocument();
    expect(panel.getByText("2.3 MB uploaded Nov 1, 2026")).toBeInTheDocument();
    expect(panel.getByText("Published", { selector: "p" })).toBeInTheDocument();
    expect(panel.getByRole("button", { name: "Unpublish" })).toBeEnabled();
    expect(panel.getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(within(sidebar(container)).getByText("Unpublish this lesson before deleting it.")).toBeInTheDocument();
    expect(within(sidebar(container)).getByRole("button", { name: "Delete lesson" })).toBeDisabled();
    expect(markup(container)).toMatchSnapshot();
  });

  test("an incomplete draft lists its blockers and can't be published", async ({ expect }) => {
    const { container } = renderCms();
    await userEvent.click(lessonButton("Prayer"));
    const panel = within(lessonPanel());
    expect(panel.getByText("Publishing blocked")).toBeInTheDocument();
    expect(panel.getByRole("button", { name: "Resolve blockers" })).toBeDisabled();
    const aside = within(sidebar(container));
    expect(aside.getByText("Add lesson audio and notes before publishing.")).toBeInTheDocument();
    expect(aside.getByText("Add a written response prompt and admin marking guide before publishing.")).toBeInTheDocument();
    expect(aside.getByText("Add at least one quiz question.")).toBeInTheDocument();
    expect(aside.getByRole("button", { name: "Delete lesson" })).toBeEnabled();
    expect(markup(container)).toMatchSnapshot();
  });

  test("editing a ready draft asks to save before publishing", async () => {
    const { container } = renderCms();
    await userEvent.click(lessonButton("Faith"));
    const panel = within(lessonPanel());
    expect(panel.getByText("Ready to publish", { selector: "p" })).toBeInTheDocument();
    expect(panel.getByRole("button", { name: "Publish lesson" })).toBeEnabled();
    await userEvent.type(panel.getByLabelText("Title"), " and works");
    expect(panel.getByText("Unsaved changes")).toBeInTheDocument();
    expect(panel.getByText("Save changes first")).toBeInTheDocument();
    expect(panel.getByRole("button", { name: "Save before publishing" })).toBeDisabled();
    expect(within(sidebar(container)).getByText("Save lesson changes before publishing.")).toBeInTheDocument();
  });

  test("switching to an empty level opens the create-lesson form", async ({ expect }) => {
    const { container } = renderCms();
    await userEvent.click(tab("Empty level"));
    expect(screen.getByText("Create lesson 1")).toBeInTheDocument();
    expect(screen.getByText("No lessons yet for this level")).toBeInTheDocument();
    expect(screen.getByText("Select a lesson to edit")).toBeInTheDocument();
    expect(screen.getByText("0 published")).toBeInTheDocument();
    expect(within(levelPanel()).getByLabelText("Title")).toHaveValue("Empty level");
    expect(within(levelPanel()).getByText("Delete this empty level from the pathway.")).toBeInTheDocument();
    expect(within(levelPanel()).getByRole("button", { name: "Delete level" })).toBeEnabled();
    expect(markup(container)).toMatchSnapshot();
  });

  test("switching back to a level picks its first lesson", async () => {
    renderCms();
    await userEvent.click(tab("Empty level"));
    await userEvent.click(tab("Foundations"));
    expect(within(lessonPanel()).getByLabelText("Title")).toHaveValue("Knowing God");
    expect(screen.queryByText(/^Create lesson/)).not.toBeInTheDocument();
  });

  test("both New level buttons toggle the create-level form, and Close shuts it", async () => {
    renderCms();
    const [tabButton, headerButton] = screen.getAllByRole("button", { name: "New level" });
    await userEvent.click(tabButton!);
    expect(screen.getByText("Create level 3")).toBeInTheDocument();
    await userEvent.click(headerButton!);
    expect(screen.queryByText("Create level 3")).not.toBeInTheDocument();
    await userEvent.click(headerButton!);
    await userEvent.click(within(createLevelPanel()).getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Create level 3")).not.toBeInTheDocument();
  });
});

describe("ContentCmsClient: levels", () => {
  test("creating a level needs a title", async () => {
    renderCms();
    await userEvent.click(screen.getAllByRole("button", { name: "New level" })[0]!);
    await userEvent.click(within(createLevelPanel()).getByRole("button", { name: "Create level" }));
    expect(within(createLevelPanel()).getByText("Level title is required.")).toBeInTheDocument();
    expect(actions.createNewLevel).not.toHaveBeenCalled();
  });

  test("creating a level adds its tab, selects it and opens a new lesson", async ({ expect }) => {
    const pending = deferred<unknown>();
    actions.createNewLevel.mockReturnValue(pending.promise);
    const { container } = renderCms();
    await userEvent.click(screen.getAllByRole("button", { name: "New level" })[0]!);
    const panel = within(createLevelPanel());
    await userEvent.type(panel.getByLabelText("Level title"), "  Growth  ");
    await userEvent.type(panel.getByLabelText("Level description"), "Going deeper");
    await userEvent.click(panel.getByRole("button", { name: "Create level" }));
    expect(actions.createNewLevel).toHaveBeenCalledWith({ title: "Growth", description: "Going deeper" });
    expect(panel.getByRole("button", { name: "Create level" })).toBeDisabled();
    await act(async () => pending.resolve({ error: null, id: 3, title: "Growth", description: "Going deeper", sortOrder: 3 }));
    expect(await screen.findByText("New level created.")).toBeInTheDocument();
    expect(tab("Growth")).toHaveTextContent("Growth0/0");
    expect(screen.queryByText(/^Create level/)).not.toBeInTheDocument();
    expect(screen.getByText("Create lesson 1")).toBeInTheDocument();
    expect(within(levelPanel()).getByLabelText("Title")).toHaveValue("Growth");
    expect(refresh).toHaveBeenCalled();
    expect(markup(container)).toMatchSnapshot();
  });

  test("a level the server refuses keeps the form open with its message", async () => {
    actions.createNewLevel.mockResolvedValue({ error: "Level title is required." });
    renderCms();
    await userEvent.click(screen.getAllByRole("button", { name: "New level" })[0]!);
    await userEvent.type(within(createLevelPanel()).getByLabelText("Level title"), "x");
    await userEvent.click(within(createLevelPanel()).getByRole("button", { name: "Create level" }));
    expect(await within(createLevelPanel()).findByText("Level title is required.")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  test("saving a level is off until something changes, then checks the title and order", async () => {
    renderCms();
    const panel = within(levelPanel());
    expect(panel.getByRole("button", { name: "Save level" })).toBeDisabled();
    await userEvent.clear(panel.getByLabelText("Title"));
    expect(panel.getByText("Unsaved changes")).toBeInTheDocument();
    await userEvent.click(panel.getByRole("button", { name: "Save level" }));
    expect(screen.getByText("Level title is required.")).toBeInTheDocument();
    await userEvent.type(panel.getByLabelText("Title"), "Foundations");
    await userEvent.clear(panel.getByLabelText("Order"));
    await userEvent.type(panel.getByLabelText("Order"), "0");
    await userEvent.click(panel.getByRole("button", { name: "Save level" }));
    expect(screen.getByText("Level order must be a whole number greater than zero.")).toBeInTheDocument();
    expect(actions.updateLevelContent).not.toHaveBeenCalled();
  });

  test("saving a level updates its tab and reorders the levels", async () => {
    const pending = deferred<unknown>();
    actions.updateLevelContent.mockReturnValue(pending.promise);
    renderCms();
    const panel = within(levelPanel());
    await userEvent.clear(panel.getByLabelText("Title"));
    await userEvent.type(panel.getByLabelText("Title"), "Basics");
    await userEvent.clear(panel.getByLabelText("Description"));
    await userEvent.clear(panel.getByLabelText("Order"));
    await userEvent.type(panel.getByLabelText("Order"), "2");
    await userEvent.click(panel.getByRole("button", { name: "Save level" }));
    expect(actions.updateLevelContent).toHaveBeenCalledWith(1, { title: "Basics", description: null, sortOrder: 2 });
    expect(panel.getByRole("button", { name: "Save level" })).toBeDisabled();
    await act(async () => pending.resolve({ error: null, id: 1, title: "Basics", description: null, sortOrder: 2 }));
    expect(await screen.findByText("Level details saved.")).toBeInTheDocument();
    const tabs = screen.getAllByRole("button", { name: /\d+\s*\/\s*\d+$/ }).map((button) => button.textContent);
    expect(tabs).toEqual(["Empty level0/0", "Basics1/3"]);
    expect(panel.queryByText("Unsaved changes")).not.toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  test("a level save the server refuses shows its message", async () => {
    actions.updateLevelContent.mockResolvedValue({ error: "Level not found." });
    renderCms();
    await userEvent.type(within(levelPanel()).getByLabelText("Title"), "!");
    await userEvent.click(within(levelPanel()).getByRole("button", { name: "Save level" }));
    expect(await screen.findByText("Level not found.")).toBeInTheDocument();
  });

  test("a level with lessons can't be deleted", () => {
    renderCms();
    const panel = within(levelPanel());
    expect(panel.getByText("Move or delete this level's lessons before deleting the level.")).toBeInTheDocument();
    expect(panel.getByRole("button", { name: "Delete level" })).toBeDisabled();
  });

  test("deleting an empty level asks first, can be cancelled, then moves to a neighbour", async () => {
    actions.removeLevelAction.mockResolvedValue({ error: null });
    renderCms();
    await userEvent.click(tab("Empty level"));
    await userEvent.click(within(levelPanel()).getByRole("button", { name: "Delete level" }));
    expect(screen.getByText("Delete Empty level from the pathway?")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Delete Empty level from the pathway?")).not.toBeInTheDocument();
    await userEvent.click(within(levelPanel()).getByRole("button", { name: "Delete level" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
    expect(actions.removeLevelAction).toHaveBeenCalledWith(2);
    expect(await screen.findByText("Deleted Empty level.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Empty level/ })).not.toBeInTheDocument();
    expect(within(lessonPanel()).getByLabelText("Title")).toHaveValue("Knowing God");
    expect(screen.queryByText(/^Create lesson/)).not.toBeInTheDocument();
  });

  test("deleting the last level opens the create-level form", async () => {
    actions.removeLevelAction.mockResolvedValue({ error: null });
    renderCms({ levels: [makeLevels()[1]!], initialQuestions: {} });
    await userEvent.click(within(levelPanel()).getByRole("button", { name: "Delete level" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
    expect(await screen.findByText("Deleted the last level. Create a new level to keep authoring.")).toBeInTheDocument();
    expect(screen.getByText("Create level 1")).toBeInTheDocument();
    expect(screen.queryByText(/^Create lesson/)).not.toBeInTheDocument();
    expect(screen.queryByText("Level details")).not.toBeInTheDocument();
  });

  test("a level delete the server refuses shows its message", async () => {
    actions.removeLevelAction.mockResolvedValue({ error: "Level not found." });
    renderCms();
    await userEvent.click(tab("Empty level"));
    await userEvent.click(within(levelPanel()).getByRole("button", { name: "Delete level" }));
    await userEvent.click(screen.getByRole("button", { name: "Confirm delete" }));
    expect(await screen.findByText("Level not found.")).toBeInTheDocument();
    expect(tab("Empty level")).toBeInTheDocument();
  });
});

describe("ContentCmsClient: lessons", () => {
  test("New lesson toggles the form, which needs a title", async () => {
    renderCms();
    await userEvent.click(screen.getByRole("button", { name: "New lesson" }));
    expect(screen.getByText("Create lesson 4")).toBeInTheDocument();
    await userEvent.click(within(createLessonPanel()).getByRole("button", { name: "Create lesson" }));
    expect(within(createLessonPanel()).getByText("Lesson title is required.")).toBeInTheDocument();
    expect(actions.createNewLesson).not.toHaveBeenCalled();
    await userEvent.click(within(createLessonPanel()).getByRole("button", { name: "Close" }));
    expect(screen.queryByText("Create lesson 4")).not.toBeInTheDocument();
  });

  test("creating a lesson adds it to the list and opens it", async ({ expect }) => {
    const pending = deferred<unknown>();
    actions.createNewLesson.mockReturnValue(pending.promise);
    const { container } = renderCms();
    await userEvent.click(screen.getByRole("button", { name: "New lesson" }));
    const panel = within(createLessonPanel());
    await userEvent.type(panel.getByLabelText("Lesson title"), " Hope ");
    await userEvent.type(panel.getByLabelText("Audio URL"), "https://example.org/hope.mp3");
    await userEvent.type(panel.getByLabelText("Starter notes"), "Hope notes");
    await userEvent.type(panel.getByLabelText("Written response prompt"), "Why hope?");
    await userEvent.type(panel.getByLabelText("Admin marking guide"), "Any answer");
    expect(panel.getByText("hope.mp3")).toBeInTheDocument();
    expect(panel.getByText("External URL")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
    await userEvent.click(panel.getByRole("button", { name: "Create lesson" }));
    expect(actions.createNewLesson).toHaveBeenCalledWith({
      levelId: 1,
      lessonNumber: 4,
      title: "Hope",
      audioUrl: "https://example.org/hope.mp3",
      audioUploadKey: null,
      audioFileName: null,
      audioFileSize: null,
      audioUploadedAt: null,
      notesContent: "Hope notes",
      responsePrompt: "Why hope?",
      responseMarkingGuide: "Any answer",
    });
    expect(panel.getByRole("button", { name: "Create lesson" })).toBeDisabled();
    await act(async () =>
      pending.resolve(
        lesson({
          id: 14,
          lessonNumber: 4,
          title: "Hope",
          audioUrl: "https://example.org/hope.mp3",
          notesContent: "Hope notes",
          responsePrompt: "Why hope?",
          responseMarkingGuide: "Any answer",
        }),
      ),
    );
    expect(await screen.findByText("New lesson created.")).toBeInTheDocument();
    expect(screen.queryByText(/^Create lesson/)).not.toBeInTheDocument();
    expect(lessonButton("Hope")).toHaveTextContent("0 questions · Incomplete draft");
    expect(tab("Foundations")).toHaveTextContent("Foundations1/4");
    expect(within(lessonPanel()).getByLabelText("Title")).toHaveValue("Hope");
    expect(refresh).toHaveBeenCalled();
  });

  test("saving a lesson checks its title and number", async () => {
    renderCms();
    await userEvent.click(lessonButton("Prayer"));
    const panel = within(lessonPanel());
    await userEvent.clear(panel.getByLabelText("Title"));
    await userEvent.click(panel.getByRole("button", { name: "Save changes" }));
    expect(panel.getByText("Lesson title is required.")).toBeInTheDocument();
    await userEvent.type(panel.getByLabelText("Title"), "Prayer");
    await userEvent.clear(panel.getByLabelText("Lesson number"));
    await userEvent.click(panel.getByRole("button", { name: "Save changes" }));
    expect(panel.getByText("Lesson number must be a whole number greater than zero.")).toBeInTheDocument();
    expect(actions.updateLessonContent).not.toHaveBeenCalled();
  });

  test("saving a lesson stores the edits, renumbers the list and confirms", async () => {
    const pending = deferred<unknown>();
    actions.updateLessonContent.mockReturnValue(pending.promise);
    renderCms();
    await userEvent.click(lessonButton("Faith"));
    const panel = within(lessonPanel());
    await userEvent.clear(panel.getByLabelText("Title"));
    await userEvent.type(panel.getByLabelText("Title"), "Living faith ");
    await userEvent.clear(panel.getByLabelText("Lesson number"));
    await userEvent.type(panel.getByLabelText("Lesson number"), "1");
    await userEvent.clear(panel.getByLabelText("Admin marking guide"));
    await userEvent.click(panel.getByRole("button", { name: "Save changes" }));
    expect(actions.updateLessonContent).toHaveBeenCalledWith(13, {
      lessonNumber: 1,
      title: "Living faith",
      audioUrl: "https://example.org/faith.mp3",
      audioUploadKey: null,
      audioFileName: null,
      audioFileSize: null,
      audioUploadedAt: null,
      notesContent: "Faith notes",
      responsePrompt: "Describe faith.",
      responseMarkingGuide: null,
    });
    expect(panel.getByRole("button", { name: "Save changes" })).toBeDisabled();
    await act(async () =>
      pending.resolve({ error: null, ...READY_DRAFT, lessonNumber: 1, title: "Living faith", responseMarkingGuide: null }),
    );
    expect(await screen.findByText("Lesson details saved.")).toBeInTheDocument();
    const list = screen.getAllByRole("button", { name: /questions · / }).map((button) => button.textContent);
    expect(list).toEqual([
      "1Living faith1 questions · Incomplete draft",
      "2Knowing God2 questions · Published",
      "3Prayer0 questions · Incomplete draft",
    ]);
    expect(within(lessonPanel()).getByText("Lesson 1")).toBeInTheDocument();
    expect(within(lessonPanel()).queryByText("Unsaved changes")).not.toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  test("a lesson save the server refuses shows its message", async () => {
    actions.updateLessonContent.mockResolvedValue({ error: "Lesson not found." });
    renderCms();
    await userEvent.click(lessonButton("Prayer"));
    await userEvent.type(within(lessonPanel()).getByLabelText("Title"), "!");
    await userEvent.click(within(lessonPanel()).getByRole("button", { name: "Save changes" }));
    expect(await within(lessonPanel()).findByText("Lesson not found.")).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  test("publishing a ready draft marks it published", async () => {
    const pending = deferred<unknown>();
    actions.publishLessonAction.mockReturnValue(pending.promise);
    renderCms();
    await userEvent.click(lessonButton("Faith"));
    await userEvent.click(within(lessonPanel()).getByRole("button", { name: "Publish lesson" }));
    expect(actions.publishLessonAction).toHaveBeenCalledWith(13);
    expect(within(lessonPanel()).getByRole("button", { name: "Publish lesson" })).toBeDisabled();
    await act(async () => pending.resolve({ error: null, ...READY_DRAFT, status: "published" }));
    expect(await screen.findByText("Lesson published.")).toBeInTheDocument();
    expect(lessonButton("Faith")).toHaveTextContent("Published");
    expect(tab("Foundations")).toHaveTextContent("Foundations2/3");
    expect(within(lessonPanel()).getByRole("button", { name: "Unpublish" })).toBeInTheDocument();
  });

  test("unpublishing returns a lesson to draft", async () => {
    actions.unpublishLessonAction.mockResolvedValue({ error: null, ...PUBLISHED, status: "draft" });
    renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    await userEvent.click(within(lessonPanel()).getByRole("button", { name: "Unpublish" }));
    expect(actions.unpublishLessonAction).toHaveBeenCalledWith(11);
    expect(await screen.findByText("Lesson returned to draft.")).toBeInTheDocument();
    expect(lessonButton("Knowing God")).toHaveTextContent("Ready to publish");
  });

  test("a publish the server refuses shows its message", async () => {
    actions.publishLessonAction.mockResolvedValue({ error: "Add lesson audio before publishing." });
    renderCms();
    await userEvent.click(lessonButton("Faith"));
    await userEvent.click(within(lessonPanel()).getByRole("button", { name: "Publish lesson" }));
    expect(await within(lessonPanel()).findByText("Add lesson audio before publishing.")).toBeInTheDocument();
    expect(lessonButton("Faith")).toHaveTextContent("Ready to publish");
  });

  test("deleting a draft asks first, can be cancelled, then opens the next lesson", async ({ expect }) => {
    const pending = deferred<unknown>();
    actions.removeLessonAction.mockReturnValue(pending.promise);
    const { container } = renderCms();
    await userEvent.click(lessonButton("Prayer"));
    const aside = within(sidebar(container));
    await userEvent.click(aside.getByRole("button", { name: "Delete lesson" }));
    expect(aside.getByText("Delete lesson 2 and all related student records?")).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
    await userEvent.click(aside.getByRole("button", { name: "Cancel" }));
    expect(aside.queryByText(/and all related student records/)).not.toBeInTheDocument();
    await userEvent.click(aside.getByRole("button", { name: "Delete lesson" }));
    await userEvent.click(aside.getByRole("button", { name: "Confirm delete" }));
    expect(actions.removeLessonAction).toHaveBeenCalledWith(12);
    expect(aside.getByRole("button", { name: "Confirm delete" })).toBeDisabled();
    await act(async () => pending.resolve({ error: null }));
    expect(await screen.findByText("Deleted lesson 2.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Prayer/ })).not.toBeInTheDocument();
    expect(within(lessonPanel()).getByLabelText("Title")).toHaveValue("Faith");
    expect(tab("Foundations")).toHaveTextContent("Foundations1/2");
  });

  test("deleting a level's only lesson leaves it empty and opens a new lesson", async () => {
    actions.removeLessonAction.mockResolvedValue({ error: null });
    const levels = makeLevels();
    levels[0] = { ...levels[0]!, lessons: [INCOMPLETE], publishedCount: 0, draftCount: 1, totalLessons: 1 };
    const { container } = renderCms({ levels });
    await userEvent.click(lessonButton("Prayer"));
    await userEvent.click(within(sidebar(container)).getByRole("button", { name: "Delete lesson" }));
    await userEvent.click(within(sidebar(container)).getByRole("button", { name: "Confirm delete" }));
    expect(await screen.findByText("Deleted lesson 2. This level has no lessons left.")).toBeInTheDocument();
    expect(screen.getByText("Create lesson 1")).toBeInTheDocument();
    expect(screen.getByText("Select a lesson to edit")).toBeInTheDocument();
  });

  test("a lesson delete the server refuses shows its message", async () => {
    actions.removeLessonAction.mockResolvedValue({ error: "Lesson not found." });
    const { container } = renderCms();
    await userEvent.click(lessonButton("Prayer"));
    await userEvent.click(within(sidebar(container)).getByRole("button", { name: "Delete lesson" }));
    await userEvent.click(within(sidebar(container)).getByRole("button", { name: "Confirm delete" }));
    expect(await within(lessonPanel()).findByText("Lesson not found.")).toBeInTheDocument();
    expect(lessonButton("Prayer")).toBeInTheDocument();
  });
});

describe("ContentCmsClient: lesson audio", () => {
  const fileInput = (container: HTMLElement) =>
    container.querySelector<HTMLInputElement>('input[type="file"]')!;

  test("uploading shows progress, then the file, ready to save", async ({ expect }) => {
    const pending = deferred<unknown>();
    upload.startUpload.mockReturnValue(pending.promise);
    const { container } = renderCms();
    await userEvent.click(lessonButton("Prayer"));
    const panel = within(lessonPanel());
    const file = new File(["sound"], "talk.mp3", { type: "audio/mpeg" });
    await userEvent.upload(fileInput(container), file);
    expect(upload.startUpload).toHaveBeenCalledWith([file]);
    expect(await panel.findByRole("button", { name: "Uploading..." })).toBeDisabled();
    act(() => upload.onUploadProgress?.(40));
    expect(panel.getByText("Uploading talk.mp3 (40%)")).toBeInTheDocument();
    expect(panel.getByRole("button", { name: "Save changes" })).toBeDisabled();
    expect(panel.getByText("Save changes first")).toBeInTheDocument();
    await act(async () =>
      pending.resolve([
        {
          ufsUrl: "https://ufs.example.com/f/abc",
          serverData: {
            url: "https://ufs.example.com/f/abc",
            uploadKey: "abc",
            fileName: "talk.mp3",
            fileSize: 512_000,
            uploadedAt: "2026-12-01T09:00:00.000Z",
          },
        },
      ]),
    );
    expect(await panel.findByText("Audio uploaded. Save the lesson to keep this file.")).toBeInTheDocument();
    expect(panel.getByLabelText("Audio URL")).toHaveValue("https://ufs.example.com/f/abc");
    expect(panel.getByText("talk.mp3")).toBeInTheDocument();
    expect(panel.getByText("Uploaded file")).toBeInTheDocument();
    expect(panel.getByText("500 KB uploaded Dec 1, 2026")).toBeInTheDocument();
    expect(panel.getByText("Unsaved changes")).toBeInTheDocument();
    expect(panel.getByRole("button", { name: "Save changes" })).toBeEnabled();
    expect(markup(container)).toMatchSnapshot();
  });

  test("an upload with no server data falls back to the file URL and name", async () => {
    upload.startUpload.mockResolvedValue([{ ufsUrl: "https://ufs.example.com/f/xyz" }]);
    const { container } = renderCms();
    await userEvent.click(lessonButton("Prayer"));
    await userEvent.upload(fileInput(container), new File(["sound"], "sermon.mp3", { type: "audio/mpeg" }));
    const panel = within(lessonPanel());
    expect(await panel.findByText("Audio uploaded. Save the lesson to keep this file.")).toBeInTheDocument();
    expect(panel.getByText("sermon.mp3")).toBeInTheDocument();
  });

  test("a failed upload says why", async () => {
    upload.startUpload.mockRejectedValue(new Error("File too large."));
    const { container } = renderCms();
    await userEvent.click(lessonButton("Prayer"));
    await userEvent.upload(fileInput(container), new File(["sound"], "talk.mp3", { type: "audio/mpeg" }));
    expect(await within(lessonPanel()).findByText("File too large.")).toBeInTheDocument();
    expect(within(lessonPanel()).getByLabelText("Audio URL")).toHaveValue("");
  });

  test("an upload with no URL is reported as a failure", async () => {
    upload.startUpload.mockResolvedValue([]);
    const { container } = renderCms();
    await userEvent.click(lessonButton("Prayer"));
    await userEvent.upload(fileInput(container), new File(["sound"], "talk.mp3", { type: "audio/mpeg" }));
    expect(await within(lessonPanel()).findByText("Upload finished without a file URL.")).toBeInTheDocument();
  });

  test("uploading for a new lesson fills the create form", async () => {
    upload.startUpload.mockResolvedValue([{ ufsUrl: "https://ufs.example.com/f/new" }]);
    const { container } = renderCms();
    await userEvent.click(tab("Empty level"));
    await userEvent.upload(fileInput(container), new File(["sound"], "intro.mp3", { type: "audio/mpeg" }));
    const panel = within(createLessonPanel());
    expect(await panel.findByText("Audio uploaded. Save the lesson to keep this file.")).toBeInTheDocument();
    expect(panel.getByLabelText("Audio URL")).toHaveValue("https://ufs.example.com/f/new");
    expect(panel.getByText("intro.mp3")).toBeInTheDocument();
    await userEvent.click(panel.getByRole("button", { name: "Remove" }));
    expect(panel.getByLabelText("Audio URL")).toHaveValue("");
    expect(panel.queryByText("intro.mp3")).not.toBeInTheDocument();
    expect(panel.queryByText("Audio uploaded. Save the lesson to keep this file.")).not.toBeInTheDocument();
  });

  test("removing the audio clears it and marks the lesson changed", async () => {
    renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    const panel = within(lessonPanel());
    expect(panel.getByRole("link", { name: "Open" })).toHaveAttribute("href", "https://cdn.example.com/audio/knowing-god.mp3");
    await userEvent.click(panel.getByRole("button", { name: "Remove" }));
    expect(panel.getByLabelText("Audio URL")).toHaveValue("");
    expect(panel.queryByRole("link", { name: "Open" })).not.toBeInTheDocument();
    expect(panel.getByText("Unsaved changes")).toBeInTheDocument();
  });

  test("typing a different URL drops the uploaded file", async () => {
    renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    const panel = within(lessonPanel());
    await userEvent.type(panel.getByLabelText("Audio URL"), "?v=2");
    expect(panel.getByText("External URL")).toBeInTheDocument();
    expect(panel.getByText("knowing-god.mp3")).toBeInTheDocument();
  });
});

describe("ContentCmsClient: quiz questions", () => {
  test("lists the questions with their answers and turns order buttons off at the ends", async () => {
    renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    const panel = within(quizPanel());
    expect(panel.getByText("2 questions configured")).toBeInTheDocument();
    expect(panel.getByText("Options: God, Chance")).toBeInTheDocument();
    expect(panel.getByText("Answer: Amen")).toBeInTheDocument();
    const up = panel.getAllByRole("button", { name: "Move up" });
    const down = panel.getAllByRole("button", { name: "Move down" });
    expect(up[0]).toBeDisabled();
    expect(up[1]).toBeEnabled();
    expect(down[0]).toBeEnabled();
    expect(down[1]).toBeDisabled();
  });

  test("an empty lesson says it has no questions", async () => {
    renderCms();
    await userEvent.click(lessonButton("Prayer"));
    expect(within(quizPanel()).getByText("0 questions configured")).toBeInTheDocument();
    expect(within(quizPanel()).getByText("No quiz questions yet")).toBeInTheDocument();
  });

  test("adding a question checks it, saves it and clears the form", async () => {
    const pending = deferred<unknown>();
    actions.addQuizQuestion.mockReturnValue(pending.promise);
    renderCms();
    await userEvent.click(lessonButton("Faith"));
    const panel = within(quizPanel());
    const add = panel.getByRole("button", { name: "Add question" });
    expect(add).toBeDisabled();
    const [newText] = panel.getAllByLabelText("Question text").slice(-1);
    await userEvent.type(newText!, "Is faith trust?");
    await userEvent.type(panel.getByLabelText("Answer options"), "Yes, No");
    await userEvent.type(panel.getByLabelText("Correct answer"), "Maybe");
    await userEvent.click(add);
    expect(panel.getByText("Correct answer must match one of the listed options.")).toBeInTheDocument();
    await userEvent.clear(panel.getByLabelText("Correct answer"));
    await userEvent.type(panel.getByLabelText("Correct answer"), "Yes");
    await userEvent.click(add);
    expect(actions.addQuizQuestion).toHaveBeenCalledWith({
      lessonId: 13,
      questionType: "multiple_choice",
      questionText: "Is faith trust?",
      options: ["Yes", "No"],
      correctAnswer: "Yes",
      sortOrder: 2,
    });
    expect(add).toBeDisabled();
    await act(async () =>
      pending.resolve(question({ id: 104, lessonId: 13, questionText: "Is faith trust?", options: ["Yes", "No"], correctAnswer: "Yes", sortOrder: 2 })),
    );
    expect(await panel.findByText("Question added.")).toBeInTheDocument();
    expect(panel.getByText("Is faith trust?")).toBeInTheDocument();
    expect(panel.getByText("Q2")).toBeInTheDocument();
    expect(panel.getByText("2 questions configured")).toBeInTheDocument();
    expect(newText).toHaveValue("");
    expect(panel.queryByText("Correct answer must match one of the listed options.")).not.toBeInTheDocument();
    expect(lessonButton("Faith")).toHaveTextContent("2 questions");
  });

  test("a short-text question has no options box and needs an answer", async () => {
    renderCms();
    await userEvent.click(lessonButton("Prayer"));
    const panel = within(quizPanel());
    await userEvent.selectOptions(panel.getByLabelText("Question type"), "short_text");
    expect(panel.queryByLabelText("Answer options")).not.toBeInTheDocument();
    await userEvent.type(panel.getByLabelText("Question text"), "Say amen");
    await userEvent.click(panel.getByRole("button", { name: "Add question" }));
    expect(panel.getByText("Short text questions need an expected answer.")).toBeInTheDocument();
    expect(actions.addQuizQuestion).not.toHaveBeenCalled();
  });

  test("editing a question opens it in place, checks it and saves", async ({ expect }) => {
    const pending = deferred<unknown>();
    actions.editQuizQuestion.mockReturnValue(pending.promise);
    const { container } = renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    const panel = within(quizPanel());
    await userEvent.click(panel.getAllByRole("button", { name: "Edit question" })[0]!);
    const [editText] = panel.getAllByLabelText("Question text");
    const [editOptions] = panel.getAllByLabelText("Answer options");
    const [editAnswer] = panel.getAllByLabelText("Correct answer");
    expect(editText).toHaveValue("Who made the world?");
    expect(editOptions).toHaveValue("God\nChance");
    expect(editAnswer).toHaveValue("God");
    expect(markup(container)).toMatchSnapshot();
    await userEvent.clear(editOptions!);
    await userEvent.click(panel.getByRole("button", { name: "Save" }));
    expect(panel.getByText("Multiple choice questions need at least two options.")).toBeInTheDocument();
    await userEvent.type(editOptions!, "God, Nobody");
    await userEvent.clear(editText!);
    await userEvent.type(editText!, "Who made everything?");
    await userEvent.click(panel.getByRole("button", { name: "Save" }));
    expect(actions.editQuizQuestion).toHaveBeenCalledWith(101, {
      questionText: "Who made everything?",
      options: ["God", "Nobody"],
      correctAnswer: "God",
    });
    expect(panel.getByRole("button", { name: "Save" })).toBeDisabled();
    await act(async () => pending.resolve({}));
    expect(await panel.findByText("Question updated.")).toBeInTheDocument();
    expect(panel.getByText("Who made everything?")).toBeInTheDocument();
    expect(panel.getByText("Options: God, Nobody")).toBeInTheDocument();
  });

  test("cancelling an edit leaves the question as it was", async () => {
    renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    const panel = within(quizPanel());
    await userEvent.click(panel.getAllByRole("button", { name: "Edit question" })[1]!);
    expect(panel.getAllByLabelText("Answer options")).toHaveLength(1);
    await userEvent.type(panel.getAllByLabelText("Question text")[0]!, " now");
    await userEvent.click(panel.getByRole("button", { name: "Cancel" }));
    expect(panel.getByText("Say the closing word")).toBeInTheDocument();
    expect(actions.editQuizQuestion).not.toHaveBeenCalled();
  });

  test("deleting a question removes it", async () => {
    actions.removeQuizQuestion.mockResolvedValue(undefined);
    renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    const panel = within(quizPanel());
    await userEvent.click(panel.getAllByRole("button", { name: "Delete question" })[0]!);
    expect(actions.removeQuizQuestion).toHaveBeenCalledWith(101);
    expect(await panel.findByText("Question removed.")).toBeInTheDocument();
    expect(panel.queryByText("Who made the world?")).not.toBeInTheDocument();
    expect(panel.getByText("1 question configured")).toBeInTheDocument();
  });

  test("moving a question swaps its place", async () => {
    actions.reorderQuizQuestion.mockResolvedValue([]);
    renderCms();
    await userEvent.click(lessonButton("Knowing God"));
    const panel = within(quizPanel());
    await userEvent.click(panel.getAllByRole("button", { name: "Move down" })[0]!);
    expect(actions.reorderQuizQuestion).toHaveBeenCalledWith(11, 101, "down");
    expect(await panel.findByText("Question order updated.")).toBeInTheDocument();
    const texts = panel.getAllByText(/^(Who made the world\?|Say the closing word)$/).map((node) => node.textContent);
    expect(texts).toEqual(["Say the closing word", "Who made the world?"]);
  });
});
