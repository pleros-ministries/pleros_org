// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, test, vi } from "vitest";

vi.mock("./new-message-dialog", () => ({ NewMessageDialog: () => null }));

import { ConversationList, type Inbox } from "./conversation-list";

const INBOX: Inbox = {
  unreadTotal: 1,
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

  test("without it, loads the list in the browser", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(INBOX), { status: 200 })));
    renderList();
    expect(screen.getByText("Loading messages…")).toBeInTheDocument();
    expect(await screen.findByText(/Finidi Okoro/)).toBeInTheDocument();
  });
});
