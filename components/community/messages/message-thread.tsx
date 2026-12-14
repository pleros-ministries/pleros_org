"use client";

import { useState } from "react";

import type {
  ConversationDetail,
  DirectMessage,
} from "@/lib/db/queries/community-messages";
import { reportMessage } from "@/app/(site)/dashboard/community/_actions/message-actions";

import { ReportDialog } from "../report-dialog";
import { MessageList } from "./message-thread/message-list";
import { ThreadFooter } from "./message-thread/thread-footer";
import { ThreadHeader } from "./message-thread/thread-header";
import { useBlockMember } from "./message-thread/use-block-member";
import { useThreadMessages } from "./message-thread/use-thread-messages";

function EarlierButton({
  loading,
  onLoad,
}: {
  loading: boolean;
  onLoad: () => void;
}) {
  return (
    <div className="mb-3 flex justify-center">
      <button
        type="button"
        onClick={onLoad}
        disabled={loading}
        className="rounded-full border border-[var(--color-community-edge)] bg-white px-3.5 py-1.5 text-xs font-medium text-[var(--color-community-ink)] disabled:opacity-60"
      >
        {loading ? "Loading…" : "Load earlier messages"}
      </button>
    </div>
  );
}

/** One private conversation: history, live updates by polling, and the composer. */
export function MessageThread({
  conversation,
  initialMessages,
  hasEarlier: initialHasEarlier,
}: {
  conversation: ConversationDetail;
  initialMessages: DirectMessage[];
  hasEarlier: boolean;
}) {
  const {
    messages,
    scrollRef,
    draft,
    setDraft,
    error,
    setError,
    send,
    sending,
    hasEarlier,
    loadingEarlier,
    loadEarlier,
  } = useThreadMessages({
    conversationId: conversation.id,
    initialMessages,
    initialHasEarlier,
  });
  const { blockPending, setBlocked, menuActions } = useBlockMember({
    conversation,
    setError,
  });
  const [reportId, setReportId] = useState<number | null>(null);

  return (
    // Fills the viewport below the shell's phone bar (`--dashboard-topbar-offset`),
    // the 50px community bar and the page's 1rem top and 2.5rem bottom padding,
    // so the composer stays on screen; dvh shrinks with the on-screen keyboard.
    <section className="flex h-[calc(100dvh-var(--dashboard-topbar-offset,0px)-6.5rem-2px)] min-h-[20rem] flex-col overflow-hidden rounded-2xl border border-[var(--color-community-edge)] bg-white ">
      <ThreadHeader other={conversation.other} menuActions={menuActions} />

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto bg-white px-3 py-4 sm:px-4"
      >
        {hasEarlier ? (
          <EarlierButton
            loading={loadingEarlier}
            onLoad={loadEarlier}
          />
        ) : null}
        <MessageList
          messages={messages}
          otherName={conversation.other.name}
          onReport={setReportId}
        />
      </div>

      <ThreadFooter
        conversation={conversation}
        error={error}
        draft={draft}
        onDraftChange={setDraft}
        onSend={send}
        sending={sending}
        blockPending={blockPending}
        onUnblock={() => setBlocked(false)}
      />

      {/* Message text stays between the two people: a report shows moderators that one message only. */}
      <ReportDialog
        open={reportId != null}
        onOpenChange={(open) => {
          if (!open) setReportId(null);
        }}
        noun="message"
        note="Moderators will see this one message only, not the rest of your conversation."
        onSubmit={(reason) =>
          reportMessage({ messageId: reportId ?? 0, reason })
        }
      />
    </section>
  );
}
