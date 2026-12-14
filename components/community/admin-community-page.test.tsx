// @vitest-environment happy-dom
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { UnitWithCounts } from "@/lib/db/queries/community-units";
import type { AdminPost, OpenFlag } from "@/lib/db/queries/community-posts";
import type { RestrictedMember } from "@/lib/db/queries/community-restrictions";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh }) }));

const actions = vi.hoisted(() => ({
  backfillCommunityUnits: vi.fn(),
  moderatePost: vi.fn(),
  publishGlobalPost: vi.fn(),
  resolveContentFlag: vi.fn(),
  restoreCommunityMember: vi.fn(),
  restrictCommunityMember: vi.fn(),
  togglePostPinned: vi.fn(),
  updateUnitStatus: vi.fn(),
  updateUnitTelegramUrl: vi.fn(),
}));
vi.mock("@/app/admin/_actions/community-actions", () => actions);

type UploadOptions = {
  onClientUploadComplete: (results: Array<{ url: string; ufsUrl?: string; key: string }>) => void;
};
const upload = vi.hoisted(() => ({
  options: null as UploadOptions | null,
  isUploading: false,
  startUpload: vi.fn(),
}));
vi.mock("@/lib/upload/uploadthing-client", () => ({
  useUploadThing: (_route: string, options: UploadOptions) => {
    upload.options = options;
    return { startUpload: upload.startUpload, isUploading: upload.isUploading };
  },
}));

import { AdminCommunityPage } from "@/components/community/admin-community-page";

function makeUnit(overrides: Partial<UnitWithCounts> = {}): UnitWithCounts {
  return {
    id: 11,
    countryCode: "NG",
    regionKey: "lagos",
    name: "Lagos",
    telegramUrl: "https://t.me/lagos",
    status: "active",
    createdAt: new Date("2026-09-01T00:00:00.000Z"),
    updatedAt: new Date("2026-09-01T00:00:00.000Z"),
    memberCount: 24,
    leaderName: "Tunde",
    pastorName: "Pastor Ade Bello",
    ...overrides,
  } as UnitWithCounts;
}

function makePost(overrides: Partial<AdminPost> = {}): AdminPost {
  return {
    id: 5,
    title: "Welcome to the new cohort",
    body: "We start on Monday.",
    pinned: false,
    status: "published",
    publishedAt: "2026-09-10T09:00:00.000Z",
    ...overrides,
  };
}

function makeFlag(overrides: Partial<OpenFlag> = {}): OpenFlag {
  return {
    id: 3,
    targetType: "post",
    targetId: 40,
    reason: "Off topic",
    reporterName: "Grace Okafor",
    createdAt: "2026-09-11T09:00:00.000Z",
    preview: "Buy my product",
    authorId: "u-spam",
    authorName: "Sam Ade",
    ...overrides,
  };
}

function makeRestricted(overrides: Partial<RestrictedMember> = {}): RestrictedMember {
  return {
    userId: "u-paused",
    name: "Kemi Johnson",
    postingBlocked: true,
    messagingBlocked: false,
    reason: "Spam",
    updatedAt: "2026-09-12T09:00:00.000Z",
    ...overrides,
  };
}

type Props = Parameters<typeof AdminCommunityPage>[0];

function renderPage(overrides: Partial<Props> = {}) {
  const props: Props = {
    units: [],
    posts: [],
    flags: [],
    restricted: [],
    enrolmentCount: 0,
    memberCount: 0,
    ...overrides,
  };
  return render(<AdminCommunityPage {...props} />);
}

function deferred<T = unknown>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

function normalise(html: string) {
  return html.replace(/_r_[0-9a-z]+_|:r[0-9a-z]+:/g, "<id>");
}

function fullProps(): Partial<Props> {
  return {
    units: [
      makeUnit(),
      makeUnit({
        id: 12,
        name: "Abuja",
        telegramUrl: null,
        status: "archived",
        memberCount: 3,
        leaderName: null,
        pastorName: null,
      }),
    ],
    posts: [
      makePost(),
      makePost({ id: 6, title: null, body: "A".repeat(60), pinned: true, status: "hidden" }),
    ],
    flags: [
      makeFlag(),
      makeFlag({
        id: 4,
        targetType: "message",
        targetId: 90,
        reason: "Rude",
        preview: "You are rude",
        authorId: "u-rude",
        authorName: "Rude Person",
      }),
      makeFlag({
        id: 8,
        targetType: "comment",
        reason: "Unkind",
        preview: null,
        authorId: null,
        authorName: null,
      }),
    ],
    restricted: [
      makeRestricted(),
      makeRestricted({
        userId: "u-both",
        name: "Bayo Ola",
        postingBlocked: true,
        messagingBlocked: true,
        reason: null,
      }),
    ],
    enrolmentCount: 30,
    memberCount: 27,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  upload.options = null;
  upload.isUploading = false;
  for (const fn of Object.values(actions)) fn.mockResolvedValue(undefined);
});

describe("AdminCommunityPage markup", () => {
  test("empty state snapshot", () => {
    const { container } = renderPage();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("full state snapshot", () => {
    const { container } = renderPage(fullProps());
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });
});

describe("AdminCommunityPage empty state", () => {
  test("says what will appear in each section", () => {
    renderPage();
    expect(screen.getByRole("heading", { name: "Community", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("0 enrolments · 0 placed in a unit.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Moderation queue" })).toBeInTheDocument();
    expect(screen.getByText("No open flags.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Paused members" })).toBeInTheDocument();
    expect(
      screen.getByText(/No one is paused\. Pause a member's posting or private messaging/),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Location groups (0)" })).toBeInTheDocument();
    expect(
      screen.getByText("No units yet. Run the backfill to create them from enrolments."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });
});

describe("AdminCommunityPage content", () => {
  test("header counts the people not yet placed", () => {
    renderPage(fullProps());
    expect(screen.getByText("30 enrolments · 27 placed in a unit · 3 not yet placed.")).toBeInTheDocument();
  });

  test("lists official posts with pinned and status labels", () => {
    renderPage(fullProps());
    expect(screen.getByText("Welcome to the new cohort")).toBeInTheDocument();
    expect(screen.getByText("A".repeat(48))).toBeInTheDocument();
    expect(screen.getByText("pinned")).toBeInTheDocument();
    expect(screen.getByText("hidden")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pin" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unpin" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Hide" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Restore" }).length).toBeGreaterThan(0);
  });

  test("moderation queue shows a reported message alone, never the conversation", () => {
    renderPage(fullProps());
    expect(screen.getByRole("heading", { name: "Moderation queue (3)" })).toBeInTheDocument();
    expect(screen.getByText("Private message")).toBeInTheDocument();
    expect(
      screen.getByText(/“Rude” · reported by Grace Okafor · only this message is shown, not the conversation/),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove message" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Pause author's messaging" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "Hide content" })).toHaveLength(2);
    // Only one post flag has a known author, so only one posting pause.
    expect(screen.getAllByRole("button", { name: "Pause author's posting" })).toHaveLength(1);
    expect(screen.getByText("Comment")).toBeInTheDocument();
  });

  test("paused members show what is paused and why", () => {
    renderPage(fullProps());
    expect(screen.getByRole("heading", { name: "Paused members (2)" })).toBeInTheDocument();
    expect(screen.getByText("Posting paused · “Spam”")).toBeInTheDocument();
    expect(screen.getByText("Posting paused · Messaging paused")).toBeInTheDocument();
  });

  test("location groups table", () => {
    renderPage(fullProps());
    expect(screen.getByRole("heading", { name: "Location groups (2)" })).toBeInTheDocument();
    const link = screen.getByRole("link", { name: "Lagos" });
    expect(link).toHaveAttribute("href", "/dashboard/community/unit/11");
    expect(screen.getByText("Not assigned")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
    const abujaRow = screen.getByRole("link", { name: "Abuja" }).closest("tr")!;
    expect(abujaRow).toHaveClass("opacity-50");
    expect(within(abujaRow).getByRole("button", { name: "Restore" })).toBeInTheDocument();
    const lagosRow = link.closest("tr")!;
    expect(within(lagosRow).getByRole("button", { name: "Archive" })).toBeInTheDocument();
    expect(within(lagosRow).getByLabelText("Telegram link")).toHaveValue("https://t.me/lagos");
    expect(within(abujaRow).getByLabelText("Telegram link")).toHaveValue("");
  });
});

describe("AdminCommunityPage actions", () => {
  test("backfill shows Working… and disables actions while pending, then reports the result", async () => {
    const user = userEvent.setup();
    const d = deferred<{ total: number; assigned: number; failed: number }>();
    actions.backfillCommunityUnits.mockReturnValue(d.promise);
    renderPage(fullProps());

    await user.click(screen.getByRole("button", { name: "Run unit backfill" }));
    const working = await screen.findByRole("button", { name: "Working…" });
    expect(working).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pin" })).toBeDisabled();
    for (const b of screen.getAllByRole("button", { name: "Dismiss" })) expect(b).toBeDisabled();
    expect(screen.getByRole("button", { name: "Archive" })).toBeDisabled();

    await act(async () => d.resolve({ total: 10, assigned: 8, failed: 2 }));
    expect(await screen.findByRole("status")).toHaveTextContent("Backfill: 8/10 placed, 2 failed.");
    expect(refresh).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Run unit backfill" })).toBeEnabled();
  });

  test("a failed action shows its error and does not refresh", async () => {
    const user = userEvent.setup();
    actions.togglePostPinned.mockRejectedValue(new Error("Not allowed."));
    renderPage(fullProps());
    await user.click(screen.getByRole("button", { name: "Pin" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Not allowed.");
    expect(refresh).not.toHaveBeenCalled();
  });

  test("a non-Error failure shows a generic message", async () => {
    const user = userEvent.setup();
    actions.moderatePost.mockRejectedValue("boom");
    renderPage(fullProps());
    await user.click(screen.getByRole("button", { name: "Hide" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Action failed.");
  });

  test.each([
    ["Pin", "togglePostPinned", { postId: 5, pinned: true }, "Pinned."],
    ["Unpin", "togglePostPinned", { postId: 6, pinned: false }, "Unpinned."],
    ["Hide", "moderatePost", { postId: 5, status: "hidden" }, "Hidden."],
  ] as const)("post %s", async (label, action, args, note) => {
    const user = userEvent.setup();
    renderPage(fullProps());
    await user.click(screen.getByRole("button", { name: label }));
    expect(await screen.findByRole("status")).toHaveTextContent(note);
    expect(actions[action]).toHaveBeenCalledWith(args);
    expect(refresh).toHaveBeenCalled();
  });

  test("restoring a hidden post publishes it", async () => {
    const user = userEvent.setup();
    renderPage({ posts: [makePost({ status: "hidden" })] });
    await user.click(screen.getByRole("button", { name: "Restore" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Restored.");
    expect(actions.moderatePost).toHaveBeenCalledWith({ postId: 5, status: "published" });
  });

  test("hide content and remove message close the flag", async () => {
    const user = userEvent.setup();
    renderPage(fullProps());
    await user.click(screen.getAllByRole("button", { name: "Hide content" })[0]);
    expect(await screen.findByRole("status")).toHaveTextContent("Content hidden, flag closed.");
    expect(actions.resolveContentFlag).toHaveBeenCalledWith({ flagId: 3, action: "hide" });

    const remove = screen.getByRole("button", { name: "Remove message" });
    await vi.waitFor(() => expect(remove).toBeEnabled());
    await user.click(remove);
    expect(await screen.findByText("Message removed, flag closed.")).toBeInTheDocument();
    expect(actions.resolveContentFlag).toHaveBeenCalledWith({ flagId: 4, action: "hide" });
  });

  test("dismiss closes the flag", async () => {
    const user = userEvent.setup();
    renderPage({ flags: [makeFlag()] });
    await user.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Flag dismissed.");
    expect(actions.resolveContentFlag).toHaveBeenCalledWith({ flagId: 3, action: "dismiss" });
  });

  test("pausing a post author pauses posting", async () => {
    const user = userEvent.setup();
    renderPage(fullProps());
    await user.click(screen.getByRole("button", { name: "Pause author's posting" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Posting paused for this member.");
    expect(actions.restrictCommunityMember).toHaveBeenCalledWith({
      userId: "u-spam",
      posting: true,
      reason: "Off topic",
    });
  });

  test("pausing a message author pauses messaging", async () => {
    const user = userEvent.setup();
    renderPage(fullProps());
    await user.click(screen.getByRole("button", { name: "Pause author's messaging" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Private messaging paused for this member.",
    );
    expect(actions.restrictCommunityMember).toHaveBeenCalledWith({
      userId: "u-rude",
      messaging: true,
      reason: "Rude",
    });
  });

  test("restoring a paused member", async () => {
    const user = userEvent.setup();
    renderPage({ restricted: [makeRestricted()] });
    await user.click(screen.getByRole("button", { name: "Restore" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Member restored.");
    expect(actions.restoreCommunityMember).toHaveBeenCalledWith("u-paused");
  });

  test("groups are archived and restored one at a time", async () => {
    const user = userEvent.setup();
    renderPage(fullProps());
    const lagosRow = screen.getByRole("link", { name: "Lagos" }).closest("tr")!;
    await user.click(within(lagosRow).getByRole("button", { name: "Archive" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Archived.");
    expect(actions.updateUnitStatus).toHaveBeenCalledTimes(1);
    expect(actions.updateUnitStatus).toHaveBeenCalledWith({ unitId: 11, status: "archived" });

    const abujaRow = screen.getByRole("link", { name: "Abuja" }).closest("tr")!;
    const restore = within(abujaRow).getByRole("button", { name: "Restore" });
    await vi.waitFor(() => expect(restore).toBeEnabled());
    await user.click(restore);
    expect(await screen.findByText("Restored.")).toBeInTheDocument();
    expect(actions.updateUnitStatus).toHaveBeenCalledTimes(2);
    expect(actions.updateUnitStatus).toHaveBeenLastCalledWith({ unitId: 12, status: "active" });
  });

  test("telegram link shows Save only once changed", async () => {
    const user = userEvent.setup();
    renderPage({ units: [makeUnit()] });
    const input = screen.getByLabelText("Telegram link");
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
    await user.clear(input);
    await user.type(input, "https://t.me/lagos2");
    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Telegram link saved.");
    expect(actions.updateUnitTelegramUrl).toHaveBeenCalledWith({
      unitId: 11,
      telegramUrl: "https://t.me/lagos2",
    });
    // Typing back the saved value hides Save again.
    await user.clear(input);
    await user.type(input, "https://t.me/lagos");
    expect(screen.queryByRole("button", { name: "Save" })).not.toBeInTheDocument();
  });
});

describe("GlobalPostComposer", () => {
  test("publish is disabled until there is a body", async () => {
    const user = userEvent.setup();
    renderPage();
    const publish = screen.getByRole("button", { name: "Publish" });
    expect(publish).toBeDisabled();
    await user.type(screen.getByLabelText("Update"), "   ");
    expect(publish).toBeDisabled();
    await user.type(screen.getByLabelText("Update"), "Hello");
    expect(publish).toBeEnabled();
  });

  test("publishes the post, Telegram opt-in and images, then clears the form", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText("Title"), "Notice");
    await user.type(screen.getByLabelText("Update"), "Class is at 8.");
    const telegram = screen.getByRole("checkbox", {
      name: "Also post to the SOGP Telegram channel",
    });
    expect(telegram).not.toBeChecked();
    await user.click(telegram);
    act(() =>
      upload.options!.onClientUploadComplete([
        { url: "https://x/a.jpg", ufsUrl: "https://ufs/a.jpg", key: "a" },
      ]),
    );
    await user.click(screen.getByRole("button", { name: "Publish" }));

    expect(await screen.findByRole("status")).toHaveTextContent("Official post published.");
    expect(actions.publishGlobalPost).toHaveBeenCalledWith({
      title: "Notice",
      body: "Class is at 8.",
      alsoTelegram: true,
      images: [{ url: "https://ufs/a.jpg", key: "a" }],
    });
    expect(screen.getByLabelText("Title")).toHaveValue("");
    expect(screen.getByLabelText("Update")).toHaveValue("");
    expect(telegram).not.toBeChecked();
    expect(screen.queryByRole("button", { name: "Remove image" })).not.toBeInTheDocument();
  });

  test("Telegram is off by default so nothing is posted there unasked", async () => {
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText("Update"), "Hi");
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await screen.findByRole("status");
    expect(actions.publishGlobalPost).toHaveBeenCalledWith(
      expect.objectContaining({ alsoTelegram: false, title: "", images: [] }),
    );
  });

  test("images: up to four, removable, add photo disabled at four", async () => {
    const user = userEvent.setup();
    const { container } = renderPage();
    act(() =>
      upload.options!.onClientUploadComplete([
        { url: "https://x/1.jpg", key: "1" },
        { url: "https://x/2.jpg", key: "2" },
        { url: "https://x/3.jpg", key: "3" },
      ]),
    );
    expect(container.querySelectorAll("img")).toHaveLength(3);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://x/1.jpg");
    expect(screen.getByRole("button", { name: "Add photo" })).toBeEnabled();

    act(() =>
      upload.options!.onClientUploadComplete([
        { url: "https://x/4.jpg", key: "4" },
        { url: "https://x/5.jpg", key: "5" },
      ]),
    );
    expect(container.querySelectorAll("img")).toHaveLength(4);
    expect(screen.getByRole("button", { name: "Add photo" })).toBeDisabled();

    await user.click(screen.getAllByRole("button", { name: "Remove image" })[0]);
    expect(container.querySelectorAll("img")).toHaveLength(3);
    expect(container.querySelector("img")).toHaveAttribute("src", "https://x/2.jpg");
    expect(screen.getByRole("button", { name: "Add photo" })).toBeEnabled();
  });

  test("choosing files uploads only as many as fit", () => {
    const { container } = renderPage();
    act(() =>
      upload.options!.onClientUploadComplete([
        { url: "https://x/1.jpg", key: "1" },
        { url: "https://x/2.jpg", key: "2" },
      ]),
    );
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const files = ["a", "b", "c"].map((n) => new File(["x"], `${n}.png`, { type: "image/png" }));
    fireEvent.change(fileInput, { target: { files } });
    expect(upload.startUpload).toHaveBeenCalledWith(files.slice(0, 2));
  });

  test("while uploading, Add photo and Publish are disabled", async () => {
    upload.isUploading = true;
    const user = userEvent.setup();
    renderPage();
    await user.type(screen.getByLabelText("Update"), "Hello");
    expect(screen.getByRole("button", { name: "Uploading…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Publish" })).toBeDisabled();
  });
});
