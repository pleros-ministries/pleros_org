import { Fragment } from "react";

import type { DirectMessage } from "@/lib/db/queries/community-messages";
import { clockTime, dayKey, dayLabel } from "@/lib/community/time";

import { isSending, startsNewDay } from "./messages";

function MessageBubble({ message }: { message: DirectMessage }) {
  if (message.body == null) {
    return (
      <p className="max-w-[80%] rounded-2xl bg-[var(--color-community-canvas)] px-3 py-2 text-sm italic text-[var(--color-community-muted)]">
        This message was removed.
      </p>
    );
  }
  const tone = message.mine
    ? "bg-[var(--color-community-blue)] text-white"
    : "border border-[var(--color-community-edge)] bg-white text-[var(--color-community-ink)]";
  return (
    <p
      className={`max-w-[80%] whitespace-pre-line break-words rounded-2xl px-3 py-2 text-sm leading-relaxed ${tone} ${
        isSending(message) ? "opacity-70" : ""
      }`}
    >
      {message.body}
    </p>
  );
}

function MessageItem({
  message,
  onReport,
}: {
  message: DirectMessage;
  onReport: (messageId: number) => void;
}) {
  // Only the other person's visible messages can be reported.
  const reportable = !message.mine && message.body != null;
  return (
    <li className={`flex flex-col ${message.mine ? "items-end" : "items-start"}`}>
      <MessageBubble message={message} />
      <p className="mt-0.5 flex items-center gap-2 px-1 text-[0.7rem] text-[var(--color-community-muted)]">
        {isSending(message) ? "Sending…" : clockTime(message.createdAt)}
        {reportable ? (
          <button
            type="button"
            onClick={() => onReport(message.id)}
            className="hover:text-[var(--color-community-ink)] hover:underline"
          >
            Report
          </button>
        ) : null}
      </p>
    </li>
  );
}

/** The thread's messages, oldest first, with a separator at each new day. */
export function MessageList({
  messages,
  otherName,
  onReport,
}: {
  messages: DirectMessage[];
  otherName: string;
  onReport: (messageId: number) => void;
}) {
  if (messages.length === 0) {
    return (
      <p className="mx-auto max-w-xs py-8 text-center text-[13px] text-[var(--color-community-muted)]">
        This is the start of your conversation with{" "}
        {otherName}. Be kind. You can block or report at any
        time.
      </p>
    );
  }
  return (
    <ol className="grid gap-1.5">
      {messages.map((message, index) => (
        <Fragment key={message.id}>
          {startsNewDay(message, messages[index - 1], dayKey) ? (
            <li className="my-2 text-center text-xs font-medium text-[var(--color-community-muted)]">
              {dayLabel(message.createdAt)}
            </li>
          ) : null}
          <MessageItem message={message} onReport={onReport} />
        </Fragment>
      ))}
    </ol>
  );
}
