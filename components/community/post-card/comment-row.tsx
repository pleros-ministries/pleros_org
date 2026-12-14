"use client";

import type { PostComment } from "@/lib/db/queries/community-comments";
import { relativeTime } from "@/lib/community/time";

import { Avatar } from "../avatar";

export type CommentRowHandlers = {
  onReply?: () => void;
  onLike: () => void;
  onModerate: (action: "hide" | "restore") => void;
  onReport: () => void;
  onMessage: (userId: string) => void;
};

function CommentBubble({ comment }: { comment: PostComment }) {
  if (comment.body == null) {
    return (
      <p className="rounded-[10px] bg-[var(--color-community-canvas)] px-3 py-2 text-[13.5px] italic text-[var(--color-community-muted)]">
        This comment was hidden.
      </p>
    );
  }
  return (
    <div className="inline-block max-w-full rounded-[10px] bg-[#f6f7f9] px-3 py-2">
      <p className="text-[12.5px] font-semibold text-[var(--color-community-ink)]">
        {comment.authorName}
      </p>
      <p className="whitespace-pre-line break-words text-[12.5px] leading-[18px] text-[var(--color-community-ink)]">
        {comment.body}
      </p>
    </div>
  );
}

/** Hide for a visible comment, Restore for a hidden one; only for moderators. */
function ModerateButton({
  hidden,
  pending,
  onModerate,
}: {
  hidden: boolean;
  pending: boolean;
  onModerate: (action: "hide" | "restore") => void;
}) {
  return hidden ? (
    <button
      type="button"
      disabled={pending}
      onClick={() => onModerate("restore")}
      className="text-[var(--color-community-blue)] hover:underline"
    >
      Restore
    </button>
  ) : (
    <button
      type="button"
      disabled={pending}
      onClick={() => onModerate("hide")}
      className="text-red-700 hover:underline"
    >
      Hide
    </button>
  );
}

export function CommentRow({
  comment,
  isAdmin,
  pending,
  onReply,
  onLike,
  onModerate,
  onReport,
  onMessage,
}: {
  comment: PostComment;
  isAdmin: boolean;
  pending: boolean;
} & CommentRowHandlers) {
  const canModerate = comment.canModerate || isAdmin;
  const hidden = comment.body == null;
  // Never on your own comment, a hidden one, or one not yet saved.
  const canReport = !comment.isMine && !hidden && comment.id > 0;
  const messageUserId = comment.messageUserId;
  return (
    <div className="flex min-w-0 items-start gap-2">
      <Avatar name={comment.authorName} size={28} />
      <div className="min-w-0 flex-1">
        <CommentBubble comment={comment} />
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 pl-3 text-[11.5px] text-[var(--color-community-muted)]">
          <button
            type="button"
            disabled={pending}
            onClick={onLike}
            aria-pressed={comment.reactedByMe}
            className={
              comment.reactedByMe
                ? "font-medium text-[var(--color-community-blue)]"
                : "hover:underline"
            }
          >
            Like{comment.reactionCount > 0 ? ` (${comment.reactionCount})` : ""}
          </button>
          {onReply ? (
            <button type="button" onClick={onReply} className="hover:underline">
              Reply
            </button>
          ) : null}
          <span className="text-[var(--color-community-muted)]">
            {relativeTime(comment.createdAt)}
          </span>
          {messageUserId ? (
            <button
              type="button"
              onClick={() => onMessage(messageUserId)}
              className="hover:underline"
            >
              Message
            </button>
          ) : null}
          {canReport ? (
            <button type="button" onClick={onReport} className="hover:underline">
              Report
            </button>
          ) : null}
          {canModerate ? (
            <ModerateButton hidden={hidden} pending={pending} onModerate={onModerate} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
