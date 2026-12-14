// @vitest-environment happy-dom
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider, useQuery, type InfiniteData } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type { FeedPost } from "@/lib/db/queries/community-posts";
import type { PostComment } from "@/lib/db/queries/community-comments";
import type { FeedPage } from "@/lib/community/feed";
import { communityKeys } from "@/lib/community/query-keys";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh: vi.fn() }) }));

const actions = vi.hoisted(() => ({
  commentOnPost: vi.fn(),
  deleteOwnPost: vi.fn(),
  editOwnPost: vi.fn(),
  moderateComment: vi.fn(),
  moderatePost: vi.fn(),
  reportContent: vi.fn(),
  sharePostToFeed: vi.fn(),
  toggleCommentLike: vi.fn(),
  toggleCommunityReaction: vi.fn(),
  togglePostPin: vi.fn(),
}));
vi.mock("@/app/(site)/dashboard/community/_actions/feed-actions", () => actions);
const openConversation = vi.fn();
vi.mock("@/app/(site)/dashboard/community/_actions/message-actions", () => ({
  openConversation: (id: string) => openConversation(id),
}));

import { CommentThread, PostCard } from "@/components/community/post-card";

const FEED_KEY = communityKeys.feed("community", { sort: "latest", filter: "all" });

function makePost(overrides: Partial<FeedPost> = {}): FeedPost {
  return {
    id: 7,
    scope: "global",
    unitId: null,
    unitName: null,
    discipleshipGroupId: null,
    discipleshipGroupName: null,
    groupId: null,
    groupName: null,
    authorKind: "member",
    authorName: "Ada Obi",
    kind: "discussion",
    topic: "prayer",
    title: "Praying for the week",
    body: "Join me in prayer this week.",
    images: [],
    pinned: false,
    publishedAt: "2026-09-10T09:42:00.000Z",
    lastActivityAt: "2026-09-10T09:42:00.000Z",
    reactionCount: 0,
    reactedByMe: false,
    commentCount: 0,
    shareCount: 0,
    sharedFrom: null,
    isMine: false,
    canManage: false,
    canComment: true,
    messageUserId: null,
    ...overrides,
  };
}

function makeComment(overrides: Partial<PostComment> = {}): PostComment {
  return {
    id: 1,
    body: "Amen to that.",
    authorName: "Tunde Bello",
    authorId: "u-tunde",
    isMine: false,
    replyToId: null,
    createdAt: new Date().toISOString(),
    status: "visible",
    reactionCount: 0,
    reactedByMe: false,
    canModerate: false,
    messageUserId: null,
    ...overrides,
  };
}

/** What the "server" returns when the feed or a thread is refetched. */
let serverPosts: FeedPost[] = [];
let serverComments: PostComment[] = [];
let commentsFail = false;

function feedData(posts: FeedPost[]): InfiniteData<FeedPage> {
  return { pages: [{ posts, nextOffset: null }], pageParams: [0] };
}

/** Renders the card from the feed cache, as the real feed does, so optimistic patches show. */
function FeedHarness(props: Omit<Parameters<typeof PostCard>[0], "post">) {
  const { data } = useQuery({
    queryKey: FEED_KEY,
    queryFn: async () => feedData(serverPosts),
    staleTime: Infinity,
  });
  const post = data?.pages[0]?.posts[0];
  return post ? <PostCard post={post} {...props} /> : null;
}

function renderCard(
  post: FeedPost,
  props: Partial<Omit<Parameters<typeof PostCard>[0], "post">> = {},
) {
  serverPosts = [post];
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  client.setQueryData(FEED_KEY, feedData([post]));
  const utils = render(
    <QueryClientProvider client={client}>
      <FeedHarness viewerName="Daniel Adeyemo" viewerUnitName={null} isAdmin={false} {...props} />
    </QueryClientProvider>,
  );
  return { client, ...utils };
}

function renderThread(props: Partial<Parameters<typeof CommentThread>[0]> = {}) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <CommentThread postId={7} viewerName="Daniel Adeyemo" isAdmin={false} {...props} />
    </QueryClientProvider>,
  );
}

beforeEach(() => {
  push.mockReset();
  openConversation.mockReset();
  for (const fn of Object.values(actions)) fn.mockReset();
  serverPosts = [];
  serverComments = [];
  commentsFail = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async () =>
      commentsFail
        ? new Response("no", { status: 500 })
        : new Response(JSON.stringify({ comments: serverComments }), { status: 200 }),
    ),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("PostCard: what the post shows", () => {
  test("a member's discussion shows its author, where it was posted, role, topic, title, body and time", () => {
    renderCard(makePost());
    const article = screen.getByRole("article");
    expect(within(article).getByText("Ada Obi")).toBeInTheDocument();
    expect(within(article).getByText("Community · Member · Prayer")).toBeInTheDocument();
    expect(within(article).getByRole("link", { name: "Praying for the week" })).toHaveAttribute(
      "href",
      "/dashboard/community/post/7",
    );
    expect(within(article).getByText("Join me in prayer this week.")).toBeInTheDocument();
    const time = article.querySelector("time");
    expect(time).toHaveAttribute("dateTime", "2026-09-10T09:42:00.000Z");
    expect(time).toHaveTextContent("10:42 am · 10 Sept 2026");
    expect(screen.queryByText("Pinned")).not.toBeInTheDocument();
    expect(screen.queryByRole("img", { name: "Official" })).not.toBeInTheDocument();
  });

  test("an official community post has the Official badge and no topic", () => {
    renderCard(makePost({ kind: "official", authorKind: "ministry", authorName: "Pleros", topic: "prayer" }));
    expect(screen.getByRole("img", { name: "Official" })).toBeInTheDocument();
    expect(screen.getByText("Community")).toBeInTheDocument();
  });

  test("an official post in a group is an Announcement, labelled with the group and role", () => {
    renderCard(
      makePost({ kind: "official", scope: "group", groupId: 4, groupName: "Lekki young adults", authorKind: "leader" }),
    );
    expect(screen.getByRole("img", { name: "Announcement" })).toBeInTheDocument();
    expect(screen.getByText("Lekki young adults · Group admin")).toBeInTheDocument();
  });

  test.each([
    [{ scope: "discipleship", discipleshipGroupName: "Wednesday group", authorKind: "leader" }, "Wednesday group · Discipler"],
    [{ scope: "discipleship", discipleshipGroupName: null, authorKind: "member" }, "Discipleship group · Disciple"],
    [{ scope: "group", groupName: null, authorKind: "member" }, "Group · Member"],
    [{ scope: "unit", unitName: "Ikeja", authorKind: "leader" }, "Ikeja · Group leader"],
    [{ scope: "unit", unitName: null, authorKind: "member" }, "Group · Group member"],
    [{ scope: "global", authorKind: "leader" }, "Community · Leader"],
    [{ scope: "global", authorKind: "ministry" }, "Community"],
  ] as const)("labels scope and role (%o)", (overrides, line) => {
    renderCard(makePost({ ...overrides, topic: null } as Partial<FeedPost>));
    expect(screen.getByText(line)).toBeInTheDocument();
  });

  test("a pinned post says so", () => {
    renderCard(makePost({ pinned: true }));
    expect(screen.getByText("Pinned")).toBeInTheDocument();
  });

  test("on its own page the title is plain text, not a link, and comments are open", async () => {
    serverComments = [];
    renderCard(makePost(), { startExpanded: true });
    expect(screen.getByRole("heading", { name: "Praying for the week" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Praying for the week" })).not.toBeInTheDocument();
    expect(await screen.findByText("No comments yet. Be the first.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Hide comments" })).not.toBeInTheDocument();
  });

  test("a post without title or body shows neither", () => {
    renderCard(makePost({ title: null, body: "" }));
    expect(screen.queryByRole("heading")).not.toBeInTheDocument();
  });

  test("one photo opens in the viewer and closes again", async () => {
    renderCard(makePost({ images: [{ url: "https://img.test/a.jpg", key: "a" }] }));
    await userEvent.click(screen.getByRole("button", { name: "Open photo" }));
    const dialog = screen.getByRole("dialog", { name: "Post image" });
    expect(dialog.querySelector("img")).toHaveAttribute("src", "https://img.test/a.jpg");
    await userEvent.click(within(dialog).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog", { name: "Post image" })).not.toBeInTheDocument();
  });

  test("several photos are numbered", () => {
    renderCard(
      makePost({
        images: [
          { url: "https://img.test/a.jpg", key: "a" },
          { url: "https://img.test/b.jpg", key: "b" },
          { url: "https://img.test/c.jpg", key: "c" },
        ],
      }),
    );
    expect(screen.getByRole("button", { name: "Open photo 1 of 3" })).toHaveClass("row-span-2");
    expect(screen.getByRole("button", { name: "Open photo 3 of 3" })).toBeInTheDocument();
  });

  test("a shared post quotes the original with its photo count", () => {
    renderCard(
      makePost({
        sharedFrom: {
          id: 3,
          authorName: "Grace Eze",
          body: "The original words.",
          images: [
            { url: "https://img.test/a.jpg", key: "a" },
            { url: "https://img.test/b.jpg", key: "b" },
          ],
        },
      }),
    );
    const quote = screen.getByRole("link", { name: /Grace Eze/ });
    expect(quote).toHaveAttribute("href", "/dashboard/community/post/3");
    expect(within(quote).getByText("The original words.")).toBeInTheDocument();
    expect(within(quote).getByText("2 photos")).toBeInTheDocument();
  });
});

describe("PostCard: liking", () => {
  test("a like shows at once and saves", async () => {
    actions.toggleCommunityReaction.mockImplementation(async () => {
      serverPosts = [makePost({ reactedByMe: true, reactionCount: 3 })];
      return { ok: true };
    });
    renderCard(makePost({ reactionCount: 2 }));
    const like = screen.getByRole("button", { name: "Like" });
    expect(like).toHaveAttribute("aria-pressed", "false");
    expect(like).toHaveTextContent("2");
    await userEvent.click(like);
    const unlike = await screen.findByRole("button", { name: "Unlike" });
    expect(unlike).toHaveAttribute("aria-pressed", "true");
    expect(unlike).toHaveTextContent("3");
    expect(actions.toggleCommunityReaction).toHaveBeenCalledWith(7);
  });

  test("an unliked post with no likes reads Like", () => {
    renderCard(makePost());
    expect(screen.getByRole("button", { name: "Like" })).toHaveTextContent("Like");
  });

  test("a failed like rolls back", async () => {
    let fail!: (e: Error) => void;
    actions.toggleCommunityReaction.mockImplementation(
      () => new Promise((_resolve, reject) => (fail = reject)),
    );
    renderCard(makePost({ reactedByMe: true, reactionCount: 1 }));
    await userEvent.click(screen.getByRole("button", { name: "Unlike" }));
    expect(await screen.findByRole("button", { name: "Like" })).toHaveTextContent("Like");
    await act(async () => fail(new Error("offline")));
    expect(await screen.findByRole("button", { name: "Unlike" })).toHaveTextContent("1");
  });
});

describe("PostCard: options menu", () => {
  async function openMenu() {
    await userEvent.click(screen.getByRole("button", { name: "Post options" }));
  }
  function menuLabels() {
    return within(document.body)
      .getAllByRole("button")
      .map((b) => b.textContent)
      .filter((t) =>
        ["Message", "Edit post", "Delete post", "Pin to top", "Unpin", "Hide post", "Report post"].some((l) =>
          t?.startsWith(l),
        ),
      );
  }

  test("someone else's post offers Message and Report only", async () => {
    renderCard(makePost({ messageUserId: "u-ada" }));
    await openMenu();
    expect(menuLabels()).toEqual(["Message Ada Obi", "Report post"]);
  });

  test("your own post offers Edit and Delete, never Report", async () => {
    renderCard(makePost({ isMine: true }));
    await openMenu();
    expect(menuLabels()).toEqual(["Edit post", "Delete post"]);
  });

  test("a manager can pin and hide", async () => {
    actions.togglePostPin.mockResolvedValue({ ok: true });
    actions.moderatePost.mockResolvedValue({ ok: true });
    renderCard(makePost({ canManage: true }));
    await openMenu();
    expect(menuLabels()).toEqual(["Pin to top", "Hide post", "Report post"]);
    await userEvent.click(screen.getByRole("button", { name: "Pin to top" }));
    expect(actions.togglePostPin).toHaveBeenCalledWith({ postId: 7, pinned: true });
    await openMenu();
    await userEvent.click(screen.getByRole("button", { name: "Hide post" }));
    expect(actions.moderatePost).toHaveBeenCalledWith({ postId: 7, action: "hide" });
  });

  test("a pinned post offers Unpin", async () => {
    actions.togglePostPin.mockResolvedValue({ ok: true });
    renderCard(makePost({ canManage: true, pinned: true }));
    await openMenu();
    await userEvent.click(screen.getByRole("button", { name: "Unpin" }));
    expect(actions.togglePostPin).toHaveBeenCalledWith({ postId: 7, pinned: false });
  });

  test("Message opens the conversation", async () => {
    openConversation.mockResolvedValue({ ok: true, conversationId: 12 });
    renderCard(makePost({ messageUserId: "u-ada" }));
    await openMenu();
    await userEvent.click(screen.getByRole("button", { name: "Message Ada Obi" }));
    expect(openConversation).toHaveBeenCalledWith("u-ada");
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/community/messages/12"));
  });

  test("a failed Message shows why", async () => {
    openConversation.mockResolvedValue({ ok: false, error: "You can't message them." });
    renderCard(makePost({ messageUserId: "u-ada" }));
    await openMenu();
    await userEvent.click(screen.getByRole("button", { name: "Message Ada Obi" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("You can't message them.");
  });

  test("Report post sends the chosen reason", async () => {
    actions.reportContent.mockResolvedValue({ ok: true });
    renderCard(makePost());
    await openMenu();
    await userEvent.click(screen.getByRole("button", { name: "Report post" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Report this post")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));
    expect(actions.reportContent).toHaveBeenCalledWith({
      targetType: "post",
      targetId: 7,
      reason: "Spam or advertising",
    });
    expect(await within(dialog).findByText("Report sent")).toBeInTheDocument();
  });
});

describe("PostCard: editing your post", () => {
  async function startEditing() {
    await userEvent.click(screen.getByRole("button", { name: "Post options" }));
    await userEvent.click(screen.getByRole("button", { name: "Edit post" }));
  }

  test("a discussion edits title, body and topic, then closes", async () => {
    actions.editOwnPost.mockResolvedValue({ ok: true });
    renderCard(makePost({ isMine: true }));
    await startEditing();
    const title = screen.getByRole("textbox", { name: "Title" });
    expect(title).toHaveValue("Praying for the week");
    expect(title).toBeRequired();
    expect(screen.getByRole("textbox", { name: "Post" })).toHaveValue("Join me in prayer this week.");
    await userEvent.clear(title);
    await userEvent.type(title, "New title");
    await userEvent.selectOptions(screen.getByRole("combobox", { name: "Topic" }), "testimony");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(actions.editOwnPost).toHaveBeenCalledWith({
      postId: 7,
      title: "New title",
      body: "Join me in prayer this week.",
      topic: "testimony",
    });
    await vi.waitFor(() =>
      expect(screen.queryByRole("textbox", { name: "Title" })).not.toBeInTheDocument(),
    );
  });

  test("an official post has an optional title and no topic", async () => {
    actions.editOwnPost.mockResolvedValue({ ok: true });
    renderCard(makePost({ isMine: true, kind: "official", title: null, topic: "prayer" }));
    await startEditing();
    const title = screen.getByPlaceholderText("Title (optional)");
    expect(title).not.toBeRequired();
    expect(screen.queryByRole("combobox", { name: "Topic" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(actions.editOwnPost).toHaveBeenCalledWith({
      postId: 7,
      title: "",
      body: "Join me in prayer this week.",
      topic: null,
    });
  });

  test("a failed save keeps the form open with the reason", async () => {
    actions.editOwnPost.mockResolvedValue({ ok: false, error: "That post is too long." });
    renderCard(makePost({ isMine: true }));
    await startEditing();
    await userEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That post is too long.");
    expect(screen.getByRole("textbox", { name: "Title" })).toBeInTheDocument();
  });

  test("Cancel closes without saving", async () => {
    renderCard(makePost({ isMine: true }));
    await startEditing();
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("textbox", { name: "Title" })).not.toBeInTheDocument();
    expect(screen.getByText("Join me in prayer this week.")).toBeInTheDocument();
    expect(actions.editOwnPost).not.toHaveBeenCalled();
  });
});

describe("PostCard: deleting your post", () => {
  function stubConfirm() {
    const confirm = vi.fn();
    vi.stubGlobal("confirm", confirm);
    window.confirm = confirm;
    return confirm;
  }

  async function deletePost() {
    await userEvent.click(screen.getByRole("button", { name: "Post options" }));
    await userEvent.click(screen.getByRole("button", { name: "Delete post" }));
  }

  test("nothing happens when you don't confirm", async () => {
    const confirm = stubConfirm().mockReturnValue(false);
    renderCard(makePost({ isMine: true }));
    await deletePost();
    expect(confirm).toHaveBeenCalledWith("Delete this post? This can't be undone.");
    expect(actions.deleteOwnPost).not.toHaveBeenCalled();
  });

  test("in the feed it deletes and stays put", async () => {
    stubConfirm().mockReturnValue(true);
    actions.deleteOwnPost.mockResolvedValue({ ok: true });
    renderCard(makePost({ isMine: true }));
    await deletePost();
    expect(actions.deleteOwnPost).toHaveBeenCalledWith(7);
    await vi.waitFor(() => expect(actions.deleteOwnPost).toHaveBeenCalled());
    expect(push).not.toHaveBeenCalled();
  });

  test.each([
    [{ scope: "global" }, "/dashboard/community"],
    [{ scope: "group", groupId: 4 }, "/dashboard/community/groups/4"],
    [{ scope: "group", groupId: null }, "/dashboard/community"],
    [{ scope: "discipleship", discipleshipGroupId: 9 }, "/dashboard/community/discipleship/9?tab=discussion"],
    [{ scope: "discipleship", discipleshipGroupId: null }, "/dashboard/community/discipleship"],
  ] as const)("on its own page it goes back to where it was posted (%o)", async (overrides, href) => {
    stubConfirm().mockReturnValue(true);
    actions.deleteOwnPost.mockResolvedValue({ ok: true });
    renderCard(makePost({ isMine: true, ...overrides } as Partial<FeedPost>), { startExpanded: true });
    await deletePost();
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith(href));
  });

  test("a failed delete says why", async () => {
    stubConfirm().mockReturnValue(true);
    actions.deleteOwnPost.mockResolvedValue({ ok: false, error: "Could not delete the post." });
    renderCard(makePost({ isMine: true }));
    await deletePost();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not delete the post.");
  });
});

describe("PostCard: sharing", () => {
  function repostForm() {
    return screen.getByRole("textbox", { name: "Your note" }).closest("form") as HTMLElement;
  }

  test.each([
    { scope: "discipleship", discipleshipGroupId: 9 },
    { scope: "group", groupId: 4 },
  ] as const)("a post that stays in its group has no Share (%o)", (overrides) => {
    renderCard(makePost({ ...overrides, shareCount: 2 } as Partial<FeedPost>));
    expect(screen.queryByRole("button", { name: /Share/ })).not.toBeInTheDocument();
  });

  test("a community post offers copy, WhatsApp and Telegram, with the count", async () => {
    renderCard(makePost({ shareCount: 3 }));
    const share = screen.getByRole("button", { name: "Share · 3" });
    await userEvent.click(share);
    expect(screen.queryByRole("button", { name: "Share to feed" })).not.toBeInTheDocument();
    const link = `${window.location.origin}/dashboard/community/post/7`;
    expect(screen.getByRole("link", { name: "WhatsApp" })).toHaveAttribute(
      "href",
      `https://wa.me/?text=${encodeURIComponent(`Praying for the week ${link}`)}`,
    );
    expect(screen.getByRole("link", { name: "Telegram" })).toHaveAttribute(
      "href",
      `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent("Praying for the week")}`,
    );
  });

  test("without a title it shares the start of the body", async () => {
    renderCard(makePost({ title: null, body: "x".repeat(200) }));
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    const href = screen.getByRole("link", { name: "Telegram" }).getAttribute("href") ?? "";
    expect(href.endsWith(`&text=${"x".repeat(120)}`)).toBe(true);
  });

  test("Copy link copies and says so", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    renderCard(makePost());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    await userEvent.click(screen.getByRole("button", { name: "Copy link" }));
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/dashboard/community/post/7`);
    expect(await screen.findByRole("button", { name: "Link copied" })).toBeInTheDocument();
  });

  test("a leader can share to the feed with a note, to their group", async () => {
    actions.sharePostToFeed.mockResolvedValue({ ok: true });
    renderCard(makePost({ sharedFrom: { id: 3, authorName: "Grace Eze", body: "Hi", images: [] } }), {
      canRepost: true,
      viewerUnitName: "Ikeja",
    });
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    await userEvent.click(screen.getByRole("button", { name: "Share to feed" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Your note" }), "Worth reading");
    const to = screen.getByRole("combobox", { name: "Share to" });
    expect(within(to).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "To the community",
      "To Ikeja",
    ]);
    await userEvent.selectOptions(to, "unit");
    await userEvent.click(within(repostForm()).getByRole("button", { name: "Share" }));
    expect(actions.sharePostToFeed).toHaveBeenCalledWith({
      sourcePostId: 3,
      scope: "unit",
      note: "Worth reading",
    });
    expect(await screen.findByRole("button", { name: "Copy link" })).toBeInTheDocument();
  });

  test("without a group of their own the repost goes to the community", async () => {
    actions.sharePostToFeed.mockResolvedValue({ ok: true });
    renderCard(makePost(), { canRepost: true });
    await userEvent.click(screen.getByRole("button", { name: "Share" }));
    await userEvent.click(screen.getByRole("button", { name: "Share to feed" }));
    expect(screen.queryByRole("combobox", { name: "Share to" })).not.toBeInTheDocument();
    await userEvent.click(within(repostForm()).getByRole("button", { name: "Share" }));
    expect(actions.sharePostToFeed).toHaveBeenCalledWith({ sourcePostId: 7, scope: "global", note: "" });
  });
});

describe("PostCard: comments", () => {
  test("the comments button opens and hides the thread", async () => {
    serverComments = [makeComment()];
    renderCard(makePost({ commentCount: 1 }));
    expect(screen.queryByText("Amen to that.")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Comments, 1" }));
    expect(await screen.findByText("Amen to that.")).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledWith("/api/community/posts/7/comments", { credentials: "same-origin" });
    await userEvent.click(screen.getByRole("button", { name: "Hide comments" }));
    expect(screen.queryByText("Amen to that.")).not.toBeInTheDocument();
  });

  test("with no comments the button reads Reply", () => {
    renderCard(makePost());
    expect(screen.getByRole("button", { name: "Comments" })).toHaveTextContent("Reply");
  });
});

describe("CommentThread", () => {
  test("loads, then lists comments with replies under them", async () => {
    serverComments = [
      makeComment({ id: 1, body: "First", authorName: "Tunde Bello" }),
      makeComment({ id: 2, body: "A reply", authorName: "Grace Eze", replyToId: 1 }),
    ];
    renderThread();
    expect(screen.getByText("Loading comments…")).toBeInTheDocument();
    expect(await screen.findByText("First")).toBeInTheDocument();
    const reply = screen.getByText("A reply");
    expect(reply.closest("div.ml-9")).not.toBeNull();
    // Only top-level comments can be replied to.
    expect(screen.getAllByRole("button", { name: "Reply" })).toHaveLength(1);
  });

  test("a failed load offers Retry", async () => {
    commentsFail = true;
    renderThread();
    expect(await screen.findByText(/Couldn't load comments\./)).toBeInTheDocument();
    commentsFail = false;
    serverComments = [makeComment()];
    await userEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Amen to that.")).toBeInTheDocument();
  });

  test("someone outside the group is asked to join and can't reply", async () => {
    serverComments = [makeComment()];
    renderThread({ canComment: false });
    expect(await screen.findByText("Amen to that.")).toBeInTheDocument();
    expect(screen.getByText("Join this group to comment.")).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Comment", hidden: true }).closest("form")).toHaveClass("hidden");
    expect(screen.queryByRole("button", { name: "Reply" })).not.toBeInTheDocument();
  });

  test("a comment shows at once under your first name and saves", async () => {
    actions.commentOnPost.mockImplementation(async () => {
      serverComments = [makeComment({ id: 5, body: "Thank you", authorName: "Daniel Adeyemo", isMine: true })];
      return { ok: true };
    });
    renderThread();
    await screen.findByText("No comments yet. Be the first.");
    await userEvent.type(screen.getByRole("textbox", { name: "Comment" }), "  Thank you  ");
    await userEvent.click(screen.getByRole("button", { name: "Post" }));
    expect(actions.commentOnPost).toHaveBeenCalledWith({ postId: 7, body: "Thank you", replyToId: null });
    expect(screen.getByRole("textbox", { name: "Comment" })).toHaveValue("");
    expect(await screen.findByText("Daniel Adeyemo")).toBeInTheDocument();
  });

  test("the optimistic comment uses your first name", async () => {
    actions.commentOnPost.mockImplementation(() => new Promise(() => {}));
    renderThread();
    await screen.findByText("No comments yet. Be the first.");
    await userEvent.type(screen.getByRole("textbox", { name: "Comment" }), "Thank you");
    await userEvent.click(screen.getByRole("button", { name: "Post" }));
    expect(await screen.findByText("Thank you")).toBeInTheDocument();
    expect(screen.getByText("Daniel")).toBeInTheDocument();
    // Not yet saved: no Report on your own pending comment.
    expect(screen.queryByRole("button", { name: "Report" })).not.toBeInTheDocument();
  });

  test("an empty comment isn't sent", async () => {
    renderThread();
    await screen.findByText("No comments yet. Be the first.");
    await userEvent.type(screen.getByRole("textbox", { name: "Comment" }), "   ");
    await userEvent.click(screen.getByRole("button", { name: "Post" }));
    expect(actions.commentOnPost).not.toHaveBeenCalled();
  });

  test("a failed comment rolls back with a message", async () => {
    actions.commentOnPost.mockRejectedValue(new Error("offline"));
    renderThread();
    await screen.findByText("No comments yet. Be the first.");
    await userEvent.type(screen.getByRole("textbox", { name: "Comment" }), "Thank you");
    await userEvent.click(screen.getByRole("button", { name: "Post" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not post your comment. Try again.");
    expect(await screen.findByText("No comments yet. Be the first.")).toBeInTheDocument();
  });

  test("replying names the comment, can be cancelled, and sends its id", async () => {
    actions.commentOnPost.mockResolvedValue({ ok: true });
    serverComments = [makeComment({ id: 1 })];
    renderThread();
    await userEvent.click(await screen.findByRole("button", { name: "Reply" }));
    expect(screen.getByText(/Replying ·/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "cancel" }));
    expect(screen.queryByText(/Replying ·/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reply" }));
    await userEvent.type(screen.getByRole("textbox", { name: "Comment" }), "Agreed");
    await userEvent.click(screen.getByRole("button", { name: "Post" }));
    expect(actions.commentOnPost).toHaveBeenCalledWith({ postId: 7, body: "Agreed", replyToId: 1 });
    expect(screen.queryByText(/Replying ·/)).not.toBeInTheDocument();
  });

  test("a comment like shows at once", async () => {
    actions.toggleCommentLike.mockImplementation(() => new Promise(() => {}));
    serverComments = [makeComment({ id: 1, reactionCount: 2 })];
    renderThread();
    const like = await screen.findByRole("button", { name: "Like (2)" });
    expect(like).toHaveAttribute("aria-pressed", "false");
    await userEvent.click(like);
    expect(await screen.findByRole("button", { name: "Like (3)" })).toHaveAttribute("aria-pressed", "true");
    expect(actions.toggleCommentLike).toHaveBeenCalledWith(1);
  });

  test("a failed comment like rolls back", async () => {
    actions.toggleCommentLike.mockRejectedValue(new Error("offline"));
    serverComments = [makeComment({ id: 1 })];
    renderThread();
    await userEvent.click(await screen.findByRole("button", { name: "Like" }));
    await vi.waitFor(() =>
      expect(screen.getByRole("button", { name: "Like" })).toHaveAttribute("aria-pressed", "false"),
    );
  });

  test("Message on a comment opens the conversation", async () => {
    openConversation.mockResolvedValue({ ok: true, conversationId: 4 });
    serverComments = [makeComment({ messageUserId: "u-tunde" })];
    renderThread();
    await userEvent.click(await screen.findByRole("button", { name: "Message" }));
    expect(openConversation).toHaveBeenCalledWith("u-tunde");
    await vi.waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/community/messages/4"));
  });

  test("your own comment has no Report; others' can be reported", async () => {
    actions.reportContent.mockResolvedValue({ ok: true });
    serverComments = [
      makeComment({ id: 1, body: "Mine", isMine: true }),
      makeComment({ id: 2, body: "Theirs" }),
    ];
    renderThread();
    await screen.findByText("Theirs");
    const reports = screen.getAllByRole("button", { name: "Report" });
    expect(reports).toHaveLength(1);
    await userEvent.click(reports[0]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Report this comment")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));
    expect(actions.reportContent).toHaveBeenCalledWith({
      targetType: "comment",
      targetId: 2,
      reason: "Spam or advertising",
    });
  });

  test("a moderator hides a comment at once and can restore a hidden one", async () => {
    actions.moderateComment.mockImplementation(() => new Promise(() => {}));
    serverComments = [
      makeComment({ id: 1, body: "Visible", canModerate: true }),
      makeComment({ id: 2, body: null, status: "hidden", canModerate: true }),
    ];
    renderThread();
    await screen.findByText("Visible");
    expect(screen.getAllByText("This comment was hidden.")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: "Restore" }));
    expect(actions.moderateComment).toHaveBeenCalledWith({ commentId: 2, action: "restore" });
    // Restore isn't optimistic; Hide is.
    expect(screen.getAllByText("This comment was hidden.")).toHaveLength(1);
  });

  test("hiding is optimistic", async () => {
    actions.moderateComment.mockImplementation(() => new Promise(() => {}));
    serverComments = [makeComment({ id: 1, body: "Visible", canModerate: true })];
    renderThread();
    await userEvent.click(await screen.findByRole("button", { name: "Hide" }));
    expect(actions.moderateComment).toHaveBeenCalledWith({ commentId: 1, action: "hide" });
    expect(await screen.findByText("This comment was hidden.")).toBeInTheDocument();
  });

  test("an admin can moderate any comment; others can't", async () => {
    serverComments = [makeComment({ id: 1, body: "Visible" })];
    const { unmount } = renderThread();
    await screen.findByText("Visible");
    expect(screen.queryByRole("button", { name: "Hide" })).not.toBeInTheDocument();
    unmount();
    renderThread({ isAdmin: true });
    expect(await screen.findByRole("button", { name: "Hide" })).toBeInTheDocument();
  });
});
