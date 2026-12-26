// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("./new-message-dialog", () => ({ NewMessageDialog: () => null }));

import { ConversationList, type Inbox } from "./conversation-list";

const INBOX: Inbox = {
  unreadTotal: 1,
  questions: [],
  conversations: [
    { id: 22, otherUserId: "u1", otherName: "Finidi Okoro", otherUnitName: "Osun, Nigeria", lastMessagePreview: "Hi sir", lastMessageAt: "2026-10-18T09:00:00.000Z", lastMessageMine: true, unreadCount: 1 } as never,
  ],
};

function renderList(initialInbox?: Inbox) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><ConversationList activeId={null} initialInbox={initialInbox} /></QueryClientProvider>);
}

afterEach(() => vi.unstubAllGlobals());

describe("ConversationList", () => {
  test("shows the list sent with the page at once, without fetching it again", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    renderList(INBOX);
    expect(screen.queryByText("Loading messages…")).not.toBeInTheDocument();
    expect(screen.getByText(/Finidi Okoro/)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  test("a leader's waiting questions sit above the chats and open where they reply", () => {
    vi.stubGlobal("fetch", vi.fn());
    const campus = { groupId: 7, groupName: "Campus fellowship", waiting: 2, oldestAt: "2026-12-23T08:00:00.000Z", latestId: 2 };
    const { unmount } = renderList({ ...INBOX, questions: [campus] });
    const one = screen.getByRole("link", { name: /^Questions from your members/ });
    expect(one).toHaveTextContent("2 to answerCampus fellowship");
    expect(one).toHaveAttribute("href", "/dashboard/community/discipleship/7?tab=checkins");
    unmount();
    renderList({ ...INBOX, questions: [campus, { ...campus, groupId: 8, groupName: "Online SOGP members", waiting: 1 }] });
    const several = screen.getByRole("link", { name: /^Questions from your members/ });
    expect(several).toHaveTextContent("3 to answer2 groups");
    expect(several).toHaveAttribute("href", "/dashboard/community/oversight/questions");
  });

  test("with nothing waiting there is no questions row", () => {
    vi.stubGlobal("fetch", vi.fn());
    renderList(INBOX);
    expect(screen.queryByText("Questions from your members")).not.toBeInTheDocument();
  });

  test("without it, loads the list in the browser", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(INBOX), { status: 200 })));
    renderList();
    expect(screen.getByText("Loading messages…")).toBeInTheDocument();
    expect(await screen.findByText(/Finidi Okoro/)).toBeInTheDocument();
  });
});
