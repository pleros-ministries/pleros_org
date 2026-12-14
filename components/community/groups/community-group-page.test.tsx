// @vitest-environment happy-dom
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { GroupDetail } from "@/lib/db/queries/community-groups";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn() }),
}));

const actions = vi.hoisted(() => ({
  leaveCommunityGroup: vi.fn(),
  removeGroupMember: vi.fn(),
  respondToGroupRequest: vi.fn(),
  setCommunityGroupArchived: vi.fn(),
  setGroupMemberModerator: vi.fn(),
  updateCommunityGroup: vi.fn(),
}));
vi.mock(
  "@/app/(site)/dashboard/community/_actions/group-actions",
  () => actions,
);

// The feed, composer and message button have their own tests; stub them so
// this file pins only what the group page itself decides.
vi.mock("../feed-composer", () => ({
  FeedComposer: (props: { officialReach: string; postingBlocked: boolean; target: { id: number } }) => (
    <div data-testid="composer">
      composer group {props.target.id} reach {props.officialReach}
      {props.postingBlocked ? " blocked" : ""}
    </div>
  ),
}));
vi.mock("../post-feed", () => ({
  PostFeed: (props: { emptyText: string; isAdmin: boolean; initialPosts: unknown[] }) => (
    <div data-testid="feed">
      feed {props.initialPosts.length} posts admin {String(props.isAdmin)}: {props.emptyText}
    </div>
  ),
}));
vi.mock("../messages/message-button", () => ({
  MessageButton: ({ userId }: { userId: string }) => (
    <button type="button">Message {userId}</button>
  ),
}));

import { CommunityGroupPage } from "./community-group-page";

const viewer = (overrides: Partial<GroupDetail["viewer"]> = {}): GroupDetail["viewer"] => ({
  isMember: true,
  isOwner: false,
  canView: true,
  canPost: true,
  canManage: false,
  join: { action: "none", reason: "member" },
  ...overrides,
});

function makeDetail(overrides: Partial<GroupDetail> = {}): GroupDetail {
  return {
    id: 7,
    name: "Morning prayer",
    description: "We pray at dawn",
    privacy: "private",
    status: "active",
    memberCount: 3,
    createdMonth: "October 2026",
    viewer: viewer(),
    members: [
      { memberId: 1, firstName: "Ada Obi", role: "owner", joinedMonth: "October 2026", isYou: false, messageUserId: "u1", manageable: false },
      { memberId: 2, firstName: "Bayo Ade", role: "moderator", joinedMonth: "November 2026", isYou: false, messageUserId: null, manageable: true },
      { memberId: 3, firstName: "Chi Eze", role: "member", joinedMonth: "December 2026", isYou: true, messageUserId: null, manageable: false },
    ],
    requests: [],
    ...overrides,
  };
}

const ownerDetail = (overrides: Partial<GroupDetail> = {}) =>
  makeDetail({
    viewer: viewer({ isOwner: true, canManage: true }),
    requests: [{ memberId: 9, firstName: "Dayo Ola", requestedAt: "2026-11-01T10:00:00.000Z" }],
    ...overrides,
  });

function renderPage(detail: GroupDetail, extra: Partial<{ isAdmin: boolean; postingBlocked: boolean }> = {}) {
  return render(
    <CommunityGroupPage
      detail={detail}
      initialPosts={[]}
      initialNextOffset={null}
      viewerName="Chi Eze"
      isAdmin={extra.isAdmin ?? false}
      postingBlocked={extra.postingBlocked ?? false}
    />,
  );
}

function markup(container: HTMLElement) {
  return container.innerHTML.replace(/(_r_|:r)[\w-]*:?/g, "«id»");
}

const confirmSpy = vi.fn<(message?: string) => boolean>();
beforeEach(() => {
  refresh.mockReset();
  for (const fn of Object.values(actions)) {
    fn.mockReset();
    fn.mockResolvedValue({ ok: true });
  }
  confirmSpy.mockReset();
  confirmSpy.mockReturnValue(true);
  window.confirm = confirmSpy;
});

const tab = (name: RegExp) => screen.getByRole("tab", { name });

describe("CommunityGroupPage: hero and tabs", () => {
  test("a member sees the hero, Add contact, Leave and no requests tab", () => {
    const { container } = renderPage(makeDetail());
    expect(screen.getByRole("heading", { level: 1, name: "Morning prayer" })).toBeInTheDocument();
    expect(screen.getByText("Private")).toBeInTheDocument();
    expect(screen.getByText(/3 members · We pray at dawn/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Add contact/ })).toHaveAttribute("href", "/dashboard/community/contacts/new");
    expect(screen.getByRole("button", { name: "Leave" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Group options" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Discussions", "Members3", "About"]);
    expect(tab(/Discussions/)).toHaveAttribute("aria-selected", "true");
    expect(markup(container)).toMatchSnapshot();
  });

  test("the owner sees You own this, requests with a count, options and no Leave", () => {
    const { container } = renderPage(ownerDetail());
    expect(screen.getByText("You own this")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Leave" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Group options" })).toBeInTheDocument();
    expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual(["Discussions", "Members3", "Requests1", "About"]);
    expect(markup(container)).toMatchSnapshot();
  });

  test("a public group has no requests tab even for a manager", () => {
    renderPage(ownerDetail({ privacy: "public", viewer: viewer({ canManage: true }) }));
    expect(screen.getByText("Public")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Requests/ })).not.toBeInTheDocument();
  });

  test("one member, closed and no description read in the hero", () => {
    renderPage(makeDetail({ memberCount: 1, status: "archived", description: "" }));
    expect(screen.getByText("1 member · Closed")).toBeInTheDocument();
  });

  test("a non-member sees neither Add contact nor Leave", () => {
    renderPage(makeDetail({ viewer: viewer({ isMember: false, canPost: false }) }));
    expect(screen.queryByRole("link", { name: /Add contact/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Leave" })).not.toBeInTheDocument();
  });
});

describe("CommunityGroupPage: discussions", () => {
  test("a member can post: composer then the feed", () => {
    renderPage(makeDetail(), { postingBlocked: true });
    expect(screen.getByTestId("composer")).toHaveTextContent("composer group 7 reach none blocked");
    expect(screen.getByTestId("feed")).toHaveTextContent("feed 0 posts admin false: Nothing here yet. Start the first discussion.");
  });

  test("a manager posts with official reach", () => {
    renderPage(ownerDetail());
    expect(screen.getByTestId("composer")).toHaveTextContent("reach all");
    expect(screen.getByTestId("feed")).toHaveTextContent("admin true");
  });

  test("someone who can view but not post is asked to join", () => {
    renderPage(makeDetail({ viewer: viewer({ isMember: false, canPost: false }) }));
    expect(screen.getByText("Join this group to post and comment.")).toBeInTheDocument();
    expect(screen.queryByTestId("composer")).not.toBeInTheDocument();
    expect(screen.getByTestId("feed")).toBeInTheDocument();
  });

  test("a closed group shows the feed but no composer", () => {
    renderPage(makeDetail({ status: "archived" }));
    expect(screen.getByText("This group is closed, so nothing new can be posted.")).toBeInTheDocument();
    expect(screen.queryByTestId("composer")).not.toBeInTheDocument();
    expect(screen.getByTestId("feed")).toBeInTheDocument();
  });

  test("a private group hides its discussions from outsiders", () => {
    const { container } = renderPage(
      makeDetail({ members: [], viewer: viewer({ isMember: false, canView: false, canPost: false }) }),
    );
    expect(screen.getByText("This is a private group. Only its members can see what is shared here.")).toBeInTheDocument();
    expect(screen.queryByTestId("feed")).not.toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("a closed group it can't view just says it's closed", () => {
    renderPage(makeDetail({ status: "archived", viewer: viewer({ canView: false }) }));
    expect(screen.getByText("This group is closed.")).toBeInTheDocument();
    expect(screen.queryByTestId("feed")).not.toBeInTheDocument();
  });
});

describe("CommunityGroupPage: members", () => {
  test("lists full names with roles, you, join month and message", async () => {
    const { container } = renderPage(makeDetail());
    await userEvent.click(tab(/Members/));
    expect(tab(/Members/)).toHaveAttribute("aria-selected", "true");
    const items = screen.getAllByRole("listitem");
    expect(items).toHaveLength(3);
    expect(within(items[0]).getByText("Owner")).toBeInTheDocument();
    expect(within(items[0]).getByRole("button", { name: "Message u1" })).toBeInTheDocument();
    expect(within(items[1]).getByText("Moderator")).toBeInTheDocument();
    expect(within(items[2]).getByText("Chi Eze (you)")).toBeInTheDocument();
    expect(within(items[2]).getByText("Joined December 2026")).toBeInTheDocument();
    // The manage menu follows what the server says the viewer may manage.
    expect(screen.getAllByRole("button", { name: /^Manage/ }).map((b) => b.getAttribute("aria-label"))).toEqual(["Manage Bayo Ade"]);
    expect(markup(container)).toMatchSnapshot();
  });

  test("outsiders of a private group can't see who is in it", async () => {
    renderPage(makeDetail({ members: [], viewer: viewer({ isMember: false, canView: false, canPost: false }) }));
    await userEvent.click(tab(/Members/));
    expect(screen.getByText("Only members can see who is in a private group.")).toBeInTheDocument();
  });

  test("a moderator may remove but not change roles", async () => {
    renderPage(makeDetail({ viewer: viewer({ canManage: true }) }));
    await userEvent.click(tab(/Members/));
    await userEvent.click(screen.getByRole("button", { name: "Manage Bayo Ade" }));
    expect(await screen.findByRole("button", { name: "Remove from group" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove and block" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /moderator/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Manage Ada Obi" })).not.toBeInTheDocument();
  });

  test("the owner removes someone as moderator", async () => {
    renderPage(ownerDetail());
    await userEvent.click(tab(/Members/));
    await userEvent.click(screen.getByRole("button", { name: "Manage Bayo Ade" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove as moderator" }));
    expect(actions.setGroupMemberModerator).toHaveBeenCalledWith({ memberId: 2, moderator: false });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("the owner makes a member a moderator", async () => {
    const detail = ownerDetail();
    detail.members[2] = { ...detail.members[2], isYou: false, manageable: true };
    renderPage(detail);
    await userEvent.click(tab(/Members/));
    await userEvent.click(screen.getByRole("button", { name: "Manage Chi Eze" }));
    await userEvent.click(await screen.findByRole("button", { name: "Make moderator" }));
    expect(actions.setGroupMemberModerator).toHaveBeenCalledWith({ memberId: 3, moderator: true });
  });

  test("remove from group runs at once", async () => {
    renderPage(ownerDetail());
    await userEvent.click(tab(/Members/));
    await userEvent.click(screen.getByRole("button", { name: "Manage Bayo Ade" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove from group" }));
    expect(actions.removeGroupMember).toHaveBeenCalledWith({ memberId: 2, block: false });
    expect(confirmSpy).not.toHaveBeenCalled();
  });

  test("remove and block asks first, by name", async () => {
    renderPage(ownerDetail());
    await userEvent.click(tab(/Members/));
    await userEvent.click(screen.getByRole("button", { name: "Manage Bayo Ade" }));
    confirmSpy.mockReturnValueOnce(false);
    await userEvent.click(await screen.findByRole("button", { name: "Remove and block" }));
    expect(confirmSpy).toHaveBeenCalledWith("Remove Bayo Ade and stop them rejoining this group?");
    expect(actions.removeGroupMember).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole("button", { name: "Manage Bayo Ade" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove and block" }));
    expect(actions.removeGroupMember).toHaveBeenCalledWith({ memberId: 2, block: true });
  });

  test("a failed action shows its message and doesn't refresh", async () => {
    actions.removeGroupMember.mockResolvedValue({ ok: false, error: "You can't remove the owner." });
    renderPage(ownerDetail());
    await userEvent.click(tab(/Members/));
    await userEvent.click(screen.getByRole("button", { name: "Manage Bayo Ade" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove from group" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("You can't remove the owner.");
    expect(refresh).not.toHaveBeenCalled();
  });

  test("a thrown action shows the generic message", async () => {
    actions.removeGroupMember.mockRejectedValue(new Error("network"));
    renderPage(ownerDetail());
    await userEvent.click(tab(/Members/));
    await userEvent.click(screen.getByRole("button", { name: "Manage Bayo Ade" }));
    await userEvent.click(await screen.findByRole("button", { name: "Remove from group" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong. Try again.");
  });
});

describe("CommunityGroupPage: requests", () => {
  test("lists who is waiting with Approve and Decline", async () => {
    const { container } = renderPage(ownerDetail());
    await userEvent.click(tab(/Requests/));
    expect(screen.getByText("Dayo Ola")).toBeInTheDocument();
    expect(screen.getByText(/^Requested · /)).toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("approve sends the member and refreshes", async () => {
    renderPage(ownerDetail());
    await userEvent.click(tab(/Requests/));
    await userEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(actions.respondToGroupRequest).toHaveBeenCalledWith({ memberId: 9, approve: true });
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("decline sends approve false", async () => {
    renderPage(ownerDetail());
    await userEvent.click(tab(/Requests/));
    await userEvent.click(screen.getByRole("button", { name: "Decline" }));
    expect(actions.respondToGroupRequest).toHaveBeenCalledWith({ memberId: 9, approve: false });
  });

  test("buttons are disabled while a response is saving", async () => {
    let resolve!: (value: { ok: true }) => void;
    actions.respondToGroupRequest.mockReturnValue(new Promise((r) => { resolve = r; }));
    renderPage(ownerDetail());
    await userEvent.click(tab(/Requests/));
    await userEvent.click(screen.getByRole("button", { name: "Approve" }));
    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Decline" })).toBeDisabled();
    resolve({ ok: true });
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Approve" })).toBeEnabled());
  });

  test("an empty list says no one is waiting", async () => {
    renderPage(ownerDetail({ requests: [] }));
    await userEvent.click(tab(/Requests/));
    expect(screen.getByText("No one is waiting to join.")).toBeInTheDocument();
  });
});

describe("CommunityGroupPage: leave and group options", () => {
  test("leave asks first, then leaves", async () => {
    renderPage(makeDetail());
    confirmSpy.mockReturnValueOnce(false);
    await userEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(confirmSpy).toHaveBeenCalledWith("Leave this group?");
    expect(actions.leaveCommunityGroup).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(actions.leaveCommunityGroup).toHaveBeenCalledWith(7);
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("leave is disabled while it saves", async () => {
    let resolve!: (value: { ok: true }) => void;
    actions.leaveCommunityGroup.mockReturnValue(new Promise((r) => { resolve = r; }));
    renderPage(makeDetail());
    await userEvent.click(screen.getByRole("button", { name: "Leave" }));
    expect(screen.getByRole("button", { name: "Leave" })).toBeDisabled();
    // Settle it: React entangles pending async transitions across roots.
    resolve({ ok: true });
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Leave" })).toBeEnabled());
  });

  test("close group asks first, then archives", async () => {
    renderPage(ownerDetail());
    await userEvent.click(screen.getByRole("button", { name: "Group options" }));
    confirmSpy.mockReturnValueOnce(false);
    await userEvent.click(await screen.findByRole("button", { name: "Close group" }));
    expect(confirmSpy).toHaveBeenCalledWith("Close this group? Members will no longer see it. You can reopen it later.");
    expect(actions.setCommunityGroupArchived).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole("button", { name: "Group options" }));
    await userEvent.click(await screen.findByRole("button", { name: "Close group" }));
    expect(actions.setCommunityGroupArchived).toHaveBeenCalledWith({ groupId: 7, archived: true });
  });

  test("a closed group reopens without asking", async () => {
    renderPage(ownerDetail({ status: "archived" }));
    await userEvent.click(screen.getByRole("button", { name: "Group options" }));
    expect(screen.queryByRole("button", { name: "Close group" })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: "Reopen group" }));
    expect(confirmSpy).not.toHaveBeenCalled();
    expect(actions.setCommunityGroupArchived).toHaveBeenCalledWith({ groupId: 7, archived: false });
  });

  test("an admin gets the options without owning the group", async () => {
    renderPage(makeDetail(), { isAdmin: true });
    await userEvent.click(screen.getByRole("button", { name: "Group options" }));
    expect(await screen.findByRole("button", { name: "Edit group" })).toBeInTheDocument();
  });

  test("Edit group in the options opens the About form", async () => {
    renderPage(ownerDetail());
    await userEvent.click(screen.getByRole("button", { name: "Group options" }));
    await userEvent.click(await screen.findByRole("button", { name: "Edit group" }));
    expect(tab(/About/)).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("textbox", { name: /Group name/ })).toHaveValue("Morning prayer");
  });
});

describe("CommunityGroupPage: about and editing", () => {
  test("a member reads the description and facts, with no edit link", async () => {
    const { container } = renderPage(makeDetail());
    await userEvent.click(tab(/About/));
    expect(screen.getByText("We pray at dawn")).toBeInTheDocument();
    expect(screen.getByText("Private: only members see discussions; joining needs approval")).toBeInTheDocument();
    expect(screen.getByText("October 2026")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit group" })).not.toBeInTheDocument();
    expect(markup(container)).toMatchSnapshot();
  });

  test("a public group with no description says so", async () => {
    renderPage(makeDetail({ privacy: "public", description: "" }));
    await userEvent.click(tab(/About/));
    expect(screen.getByText("This group has not added a description yet.")).toBeInTheDocument();
    expect(screen.getByText("Public: anyone in the community can read and join")).toBeInTheDocument();
  });

  test("the owner edits and saves, then the form closes", async () => {
    renderPage(ownerDetail());
    await userEvent.click(tab(/About/));
    await userEvent.click(screen.getByRole("button", { name: "Edit group" }));
    const name = screen.getByRole("textbox", { name: /Group name/ });
    await userEvent.clear(name);
    await userEvent.type(name, "Dawn prayer");
    await userEvent.click(screen.getByRole("radio", { name: /Public/ }));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(actions.updateCommunityGroup).toHaveBeenCalledWith({
      groupId: 7,
      name: "Dawn prayer",
      description: "We pray at dawn",
      privacy: "public",
    });
    await vi.waitFor(() => expect(screen.queryByRole("button", { name: "Save changes" })).not.toBeInTheDocument());
    expect(refresh).toHaveBeenCalled();
  });

  test("the form shows Saving… and disables save while it saves", async () => {
    let resolve!: (value: { ok: false; error: string }) => void;
    actions.updateCommunityGroup.mockReturnValue(new Promise((r) => { resolve = r; }));
    const { container } = renderPage(ownerDetail());
    await userEvent.click(tab(/About/));
    await userEvent.click(screen.getByRole("button", { name: "Edit group" }));
    expect(markup(container)).toMatchSnapshot();
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
    resolve({ ok: false, error: "Try again." });
    expect(await screen.findByRole("button", { name: "Save changes" })).toBeEnabled();
  });

  test("a failed save keeps the form open with the message", async () => {
    actions.updateCommunityGroup.mockResolvedValue({ ok: false, error: "That name is taken." });
    renderPage(ownerDetail());
    await userEvent.click(tab(/About/));
    await userEvent.click(screen.getByRole("button", { name: "Edit group" }));
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("That name is taken.");
    expect(screen.getByRole("button", { name: "Save changes" })).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  test("cancel closes the form without saving", async () => {
    renderPage(ownerDetail());
    await userEvent.click(tab(/About/));
    await userEvent.click(screen.getByRole("button", { name: "Edit group" }));
    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("We pray at dawn")).toBeInTheDocument();
    expect(actions.updateCommunityGroup).not.toHaveBeenCalled();
  });
});
