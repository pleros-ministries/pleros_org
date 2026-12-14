// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import type {
  ConversationDetail,
  DirectMessage,
} from "@/lib/db/queries/community-messages";
import { communityKeys } from "@/lib/community/query-keys";

const { refresh, actions } = vi.hoisted(() => ({
  refresh: vi.fn(),
  actions: {
    blockMember: vi.fn(),
    markConversationSeen: vi.fn(),
    reportMessage: vi.fn(),
    sendDirectMessage: vi.fn(),
    unblockMember: vi.fn(),
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn() }),
}));
vi.mock(
  "@/app/(site)/dashboard/community/_actions/message-actions",
  () => actions,
);

import { MessageThread } from "./message-thread";

const CONVERSATION: ConversationDetail = {
  id: 7,
  other: { userId: "u-ada", name: "Ada Obi", unitName: "Lekki group" },
  blockedByMe: false,
  sendBlockedReason: null,
};

const MESSAGES: DirectMessage[] = [
  { id: 11, body: "Hello Ada", mine: true, createdAt: "2025-10-03T09:05:00.000Z" },
  { id: 12, body: "Hi there,\nhow are you?", mine: false, createdAt: "2025-10-03T09:07:00.000Z" },
  { id: 13, body: null, mine: false, createdAt: "2025-10-04T10:00:00.000Z" },
  { id: 14, body: "Doing well", mine: false, createdAt: "2025-10-04T10:15:00.000Z" },
];

let fetchMock: ReturnType<typeof vi.fn>;
let client: QueryClient;

function normalise(html: string) {
  return html
    .replace(/_r_[0-9a-z]+_/g, "_r_ID_")
    .replace(/:r[0-9a-z]+:/g, ":rID:")
    .replace(/«r[0-9a-z]+»/g, "«rID»");
}

function renderThread(
  props: Partial<{
    conversation: ConversationDetail;
    initialMessages: DirectMessage[];
    hasEarlier: boolean;
  }> = {},
) {
  client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <MessageThread
        conversation={props.conversation ?? CONVERSATION}
        initialMessages={props.initialMessages ?? MESSAGES}
        hasEarlier={props.hasEarlier ?? false}
      />
    </QueryClientProvider>,
  );
}

function jsonResponse(messages: DirectMessage[]) {
  return { ok: true, json: async () => ({ messages }) } as Response;
}

/** Waits for the mount-time poll so the thread is settled before asserting. */
async function settle() {
  await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled());
  await act(async () => {});
}

beforeEach(() => {
  refresh.mockReset();
  for (const action of Object.values(actions)) action.mockReset();
  actions.markConversationSeen.mockResolvedValue(undefined);
  fetchMock = vi.fn(async () => jsonResponse([]));
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("MessageThread: what people see", () => {
  test("an empty conversation invites a kind first message", async () => {
    const { container } = renderThread({ initialMessages: [] });
    await settle();
    expect(
      screen.getByText(
        "This is the start of your conversation with Ada Obi. Be kind. You can block or report at any time.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Lekki group")).toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("messages are grouped by day, mine and theirs apart, with Report on theirs only", async () => {
    const { container } = renderThread();
    await settle();
    expect(screen.getByText("3 Oct")).toBeInTheDocument();
    expect(screen.getByText("4 Oct")).toBeInTheDocument();
    expect(screen.getByText("This message was removed.")).toBeInTheDocument();
    expect(screen.getByText("10:05")).toBeInTheDocument();
    // One Report per visible message from the other person; none on mine or a removed one.
    expect(screen.getAllByRole("button", { name: "Report" })).toHaveLength(2);
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("the unit line is left out when the other person has none", async () => {
    renderThread({
      conversation: { ...CONVERSATION, other: { ...CONVERSATION.other, unitName: null } },
    });
    await settle();
    expect(screen.queryByText("Lekki group")).not.toBeInTheDocument();
  });

  test("blocked by me: the composer is replaced by an Unblock line", async () => {
    const { container } = renderThread({
      conversation: { ...CONVERSATION, blockedByMe: true },
    });
    await settle();
    expect(screen.getByText(/You blocked Ada Obi\./)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("a reason to not send replaces the composer", async () => {
    renderThread({
      conversation: { ...CONVERSATION, sendBlockedReason: "Ada Obi isn't taking messages." },
    });
    await settle();
    expect(screen.getByText("Ada Obi isn't taking messages.")).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  });

  test("nothing in the thread says anyone else can read it", async () => {
    const { container } = renderThread();
    await settle();
    expect(container.textContent).not.toMatch(/leader|admin|pastor|overs/i);
  });
});

describe("MessageThread: reading and polling", () => {
  test("polls only for messages newer than the newest shown, and adds them", async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse([{ id: 15, body: "New one", mine: false, createdAt: "2025-10-04T11:00:00.000Z" }]),
    );
    renderThread();
    expect(await screen.findByText("New one")).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith("/api/community/messages/7?after=14", {
      credentials: "same-origin",
    });
    await vi.waitFor(() =>
      expect(actions.markConversationSeen).toHaveBeenLastCalledWith({ conversationId: 7, upToId: 15 }),
    );
  });

  test("opening marks the newest incoming message read and refreshes the counts", async () => {
    renderThread();
    const invalidate = vi.spyOn(client, "invalidateQueries");
    await settle();
    expect(actions.markConversationSeen).toHaveBeenCalledWith({ conversationId: 7, upToId: 14 });
    await vi.waitFor(() => {
      expect(invalidate).toHaveBeenCalledWith({ queryKey: communityKeys.conversations() });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: communityKeys.unreadMessages() });
    });
  });

  test("a thread with only my messages marks nothing read", async () => {
    renderThread({ initialMessages: [MESSAGES[0]] });
    await settle();
    expect(actions.markConversationSeen).not.toHaveBeenCalled();
  });
});

describe("MessageThread: sending", () => {
  test("Send is off until there is something to send", async () => {
    renderThread();
    await settle();
    const send = screen.getByRole("button", { name: "Send message" });
    expect(send).toBeDisabled();
    await userEvent.type(screen.getByRole("textbox", { name: "Message Ada Obi" }), "   ");
    expect(send).toBeDisabled();
  });

  test("a sent message shows at once as Sending…, then as sent", async () => {
    let resolve!: (value: unknown) => void;
    actions.sendDirectMessage.mockReturnValue(new Promise((r) => (resolve = r)));
    renderThread();
    await settle();
    const box = screen.getByRole("textbox", { name: "Message Ada Obi" });
    await userEvent.type(box, "  On my way  ");
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(actions.sendDirectMessage).toHaveBeenCalledWith({ conversationId: 7, body: "On my way" });
    expect(screen.getByText("On my way")).toHaveClass("opacity-70");
    expect(screen.getByText("Sending…")).toBeInTheDocument();
    expect(box).toHaveValue("");
    // While it sends, Send stays off even with a new draft.
    await userEvent.type(box, "x");
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();

    const invalidate = vi.spyOn(client, "invalidateQueries");
    await act(async () => {
      resolve({
        ok: true,
        message: { id: 20, body: "On my way", mine: true, createdAt: "2025-10-04T12:00:00.000Z" },
      });
    });
    await vi.waitFor(() => expect(screen.queryByText("Sending…")).not.toBeInTheDocument());
    expect(screen.getByText("On my way")).not.toHaveClass("opacity-70");
    expect(screen.getByText("13:00")).toBeInTheDocument();
    expect(invalidate).toHaveBeenCalledWith({ queryKey: communityKeys.conversations() });
  });

  test("a failed send takes the message back, restores the draft and says why", async () => {
    actions.sendDirectMessage.mockResolvedValue({ ok: false, error: "You can't message Ada Obi." });
    renderThread();
    await settle();
    const box = screen.getByRole("textbox", { name: "Message Ada Obi" });
    await userEvent.type(box, "Hello again");
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("You can't message Ada Obi.");
    expect(box).toHaveValue("Hello again");
    expect(screen.queryByText("Sending…")).not.toBeInTheDocument();
    expect(screen.queryAllByText("Hello again", { selector: "p" })).toHaveLength(0);
  });

  test("a thrown error that isn't an Error falls back to a plain message", async () => {
    actions.sendDirectMessage.mockRejectedValue("boom");
    renderThread();
    await settle();
    await userEvent.type(screen.getByRole("textbox"), "Hi");
    await userEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not send your message. Try again.");
  });

  test("Enter sends on a keyboard; Shift+Enter makes a new line", async () => {
    actions.sendDirectMessage.mockResolvedValue({
      ok: true,
      message: { id: 30, body: "Line", mine: true, createdAt: "2025-10-04T12:00:00.000Z" },
    });
    renderThread();
    await settle();
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "Line{Shift>}{Enter}{/Shift}");
    expect(actions.sendDirectMessage).not.toHaveBeenCalled();
    await userEvent.type(box, "{Enter}");
    expect(actions.sendDirectMessage).toHaveBeenCalledWith({ conversationId: 7, body: "Line" });
  });

  test("Enter keeps a new line on a touch keyboard", async () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: true })));
    renderThread();
    await settle();
    const box = screen.getByRole("textbox");
    await userEvent.type(box, "Line{Enter}");
    expect(actions.sendDirectMessage).not.toHaveBeenCalled();
    expect(box).toHaveValue("Line\n");
  });

  test("a counter appears only near the length limit", async () => {
    renderThread();
    await settle();
    const box = screen.getByRole("textbox");
    expect(box).toHaveAttribute("maxlength", "2000");
    fireEvent.change(box, { target: { value: "a".repeat(1800) } });
    expect(screen.queryByText("1800/2000")).not.toBeInTheDocument();
    fireEvent.change(box, { target: { value: "a".repeat(1801) } });
    expect(screen.getByText("1801/2000")).toBeInTheDocument();
  });
});

describe("MessageThread: earlier messages", () => {
  test("loads earlier messages before the oldest, and hides the button when there are no more", async () => {
    renderThread({ hasEarlier: true });
    await settle();
    let resolve!: (value: Response) => void;
    fetchMock.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    await userEvent.click(screen.getByRole("button", { name: "Load earlier messages" }));
    expect(screen.getByRole("button", { name: "Loading…" })).toBeDisabled();
    expect(fetchMock).toHaveBeenLastCalledWith("/api/community/messages/7?before=11", {
      credentials: "same-origin",
    });
    await act(async () => {
      resolve(
        jsonResponse([{ id: 5, body: "Long ago", mine: false, createdAt: "2025-09-01T08:00:00.000Z" }]),
      );
    });
    expect(screen.getByText("Long ago")).toBeInTheDocument();
    expect(screen.getByText("1 Sept")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /earlier|Loading/ })).not.toBeInTheDocument();
  });

  test("keeps the button when a full page came back", async () => {
    renderThread({ hasEarlier: true });
    await settle();
    const page = Array.from({ length: 50 }, (_, i) => ({
      id: i + 1,
      body: `Old ${i + 1}`,
      mine: false,
      createdAt: "2025-09-01T08:00:00.000Z",
    }));
    fetchMock.mockResolvedValueOnce(jsonResponse(page));
    await userEvent.click(screen.getByRole("button", { name: "Load earlier messages" }));
    expect(await screen.findByText("Old 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Load earlier messages" })).toBeEnabled();
  });

  test("a failed load says so", async () => {
    renderThread({ hasEarlier: true });
    await settle();
    fetchMock.mockResolvedValueOnce({ ok: false } as Response);
    await userEvent.click(screen.getByRole("button", { name: "Load earlier messages" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not load earlier messages. Try again.");
    expect(screen.getByRole("button", { name: "Load earlier messages" })).toBeEnabled();
  });
});

describe("MessageThread: blocking and reporting", () => {
  test("Block asks first, then blocks and refreshes", async () => {
    const confirm = vi.fn(() => true);
    vi.stubGlobal("confirm", confirm);
    actions.blockMember.mockResolvedValue({ ok: true });
    renderThread();
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Conversation options" }));
    await userEvent.click(await screen.findByRole("button", { name: "Block Ada Obi" }));
    expect(confirm).toHaveBeenCalledWith(
      "Block Ada Obi? Neither of you will be able to message the other.",
    );
    expect(actions.blockMember).toHaveBeenCalledWith("u-ada");
    await vi.waitFor(() => expect(refresh).toHaveBeenCalled());
  });

  test("Block does nothing when the question is declined", async () => {
    vi.stubGlobal("confirm", vi.fn(() => false));
    renderThread();
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Conversation options" }));
    await userEvent.click(await screen.findByRole("button", { name: "Block Ada Obi" }));
    expect(actions.blockMember).not.toHaveBeenCalled();
  });

  test("the menu offers Unblock when blocked", async () => {
    actions.unblockMember.mockResolvedValue({ ok: true });
    renderThread({ conversation: { ...CONVERSATION, blockedByMe: true } });
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Conversation options" }));
    await userEvent.click(await screen.findByRole("button", { name: "Unblock Ada Obi" }));
    expect(actions.unblockMember).toHaveBeenCalledWith("u-ada");
  });

  test("Unblock is off while it saves, then refreshes", async () => {
    let resolve!: (value: unknown) => void;
    actions.unblockMember.mockReturnValue(new Promise((r) => (resolve = r)));
    renderThread({ conversation: { ...CONVERSATION, blockedByMe: true } });
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Unblock" }));
    expect(screen.getByRole("button", { name: "Unblock" })).toBeDisabled();
    await act(async () => resolve({ ok: true }));
    expect(refresh).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Unblock" })).toBeEnabled();
  });

  test("a refused unblock shows the reason and doesn't refresh", async () => {
    actions.unblockMember.mockResolvedValue({ ok: false, error: "Couldn't unblock. Try again." });
    renderThread({ conversation: { ...CONVERSATION, blockedByMe: true } });
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Unblock" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't unblock. Try again.");
    expect(refresh).not.toHaveBeenCalled();
  });

  test("a failed unblock says to try again", async () => {
    actions.unblockMember.mockRejectedValue(new Error("network"));
    renderThread({ conversation: { ...CONVERSATION, blockedByMe: true } });
    await settle();
    await userEvent.click(screen.getByRole("button", { name: "Unblock" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not update that. Try again.");
  });

  test("reporting a message says moderators see that one message only", async () => {
    actions.reportMessage.mockResolvedValue({ ok: true });
    renderThread();
    await settle();
    await userEvent.click(screen.getAllByRole("button", { name: "Report" })[1]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Report this message")).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      "Moderators will see this one message only, not the rest of your conversation.",
    );
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));
    expect(actions.reportMessage).toHaveBeenCalledWith({ messageId: 14, reason: "Spam or advertising" });
    expect(await within(dialog).findByText("Report sent")).toBeInTheDocument();
  });
});
