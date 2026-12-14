import type { KeyboardEvent } from "react";
import { SendIcon } from "lucide-react";

import type { ConversationDetail } from "@/lib/db/queries/community-messages";
import { DM_BODY_MAX } from "@/lib/community/messaging";

/** Enter sends on a keyboard; touch keyboards keep it as a new line. */
function sendsOnEnter(event: KeyboardEvent<HTMLTextAreaElement>): boolean {
  return (
    event.key === "Enter" &&
    !event.shiftKey &&
    !event.nativeEvent.isComposing &&
    !window.matchMedia("(pointer: coarse)").matches
  );
}

function Composer({
  otherName,
  draft,
  onDraftChange,
  onSend,
  sending,
}: {
  otherName: string;
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: () => void;
  sending: boolean;
}) {
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onSend();
      }}
    >
      <label className="min-w-0 flex-1">
        <span className="sr-only">
          Message {otherName}
        </span>
        <textarea
          value={draft}
          onChange={(event) => onDraftChange(event.target.value)}
          onKeyDown={(event) => {
            if (sendsOnEnter(event)) {
              event.preventDefault();
              onSend();
            }
          }}
          placeholder="Write a message…"
          rows={1}
          maxLength={DM_BODY_MAX}
          className="max-h-32 min-h-9 w-full resize-none rounded-2xl border border-[var(--color-community-edge)] bg-white px-3.5 py-2.5 text-base outline-none focus:border-[var(--color-community-edge-strong)]"
        />
      </label>
      <button
        type="submit"
        disabled={!draft.trim() || sending}
        aria-label="Send message"
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--color-community-blue)] text-white disabled:opacity-40"
      >
        <SendIcon className="size-[18px]" strokeWidth={2} />
      </button>
    </form>
  );
}

function BlockedLine({
  otherName,
  blockPending,
  onUnblock,
}: {
  otherName: string;
  blockPending: boolean;
  onUnblock: () => void;
}) {
  return (
    <p className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--color-community-ink)]">
      You blocked {otherName}.
      <button
        type="button"
        disabled={blockPending}
        onClick={onUnblock}
        className="font-medium text-[var(--color-community-blue)] underline underline-offset-2 disabled:opacity-60"
      >
        Unblock
      </button>
    </p>
  );
}

/** The error line, then the composer, or why it is closed, then the length counter. */
export function ThreadFooter({
  conversation,
  error,
  draft,
  onDraftChange,
  onSend,
  sending,
  blockPending,
  onUnblock,
}: {
  conversation: ConversationDetail;
  error: string | null;
  draft: string;
  onDraftChange: (draft: string) => void;
  onSend: () => void;
  sending: boolean;
  blockPending: boolean;
  onUnblock: () => void;
}) {
  const otherName = conversation.other.name;
  const nearLimit = draft.length > DM_BODY_MAX - 200;

  let body;
  if (conversation.blockedByMe) {
    body = (
      <BlockedLine
        otherName={otherName}
        blockPending={blockPending}
        onUnblock={onUnblock}
      />
    );
  } else if (conversation.sendBlockedReason) {
    body = (
      <p className="text-[13px] text-[var(--color-community-ink)]">
        {conversation.sendBlockedReason}
      </p>
    );
  } else {
    body = (
      <Composer
        otherName={otherName}
        draft={draft}
        onDraftChange={onDraftChange}
        onSend={onSend}
        sending={sending}
      />
    );
  }

  return (
    <footer className="border-t border-[var(--color-community-edge)] p-3">
      {error ? (
        <p role="alert" className="mb-2 text-[13px] text-red-700">
          {error}
        </p>
      ) : null}

      {body}

      {nearLimit ? (
        <p className="mt-1 text-right text-xs text-[var(--color-community-muted)]">
          {draft.length}/{DM_BODY_MAX}
        </p>
      ) : null}
    </footer>
  );
}
