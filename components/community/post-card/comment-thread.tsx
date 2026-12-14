"use client";

import { useState } from "react";

import type { PostComment } from "@/lib/db/queries/community-comments";
import { reportContent } from "@/app/(site)/dashboard/community/_actions/feed-actions";

import { useOpenConversation } from "../messages/use-open-conversation";
import { ReportDialog } from "../report-dialog";
import { CommentComposer } from "./comment-composer";
import { CommentRow } from "./comment-row";
import { groupReplies } from "./feed-cache";
import { useCommentThread } from "./use-comment-thread";

const quietText = "text-[12px] text-[var(--color-community-muted)]";

type ListHandlers = {
  isAdmin: boolean;
  pending: boolean;
  onReply?: (commentId: number) => void;
  onLike: (commentId: number) => void;
  onModerate: (commentId: number, action: "hide" | "restore") => void;
  onReport: (commentId: number) => void;
  onMessage: (userId: string) => void;
};

function rowProps(comment: PostComment, h: ListHandlers) {
  return {
    comment,
    isAdmin: h.isAdmin,
    pending: h.pending,
    onLike: () => h.onLike(comment.id),
    onModerate: (action: "hide" | "restore") => h.onModerate(comment.id, action),
    onReport: () => h.onReport(comment.id),
    onMessage: h.onMessage,
  };
}

/** Top-level comments, each with its replies indented under it. Only top-level comments take replies. */
function CommentList({ comments, ...handlers }: { comments: PostComment[] } & ListHandlers) {
  const { topLevel, repliesByParent } = groupReplies(comments);
  const { onReply } = handlers;
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {topLevel.map((comment) => (
        <li key={comment.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
          <CommentRow
            {...rowProps(comment, handlers)}
            onReply={onReply ? () => onReply(comment.id) : undefined}
          />
          {(repliesByParent.get(comment.id) ?? []).map((reply) => (
            <div key={reply.id} className="ml-9 min-w-0">
              <CommentRow {...rowProps(reply, handlers)} />
            </div>
          ))}
        </li>
      ))}
    </ul>
  );
}

function ThreadBody({
  isLoading,
  isError,
  onRetry,
  comments,
  ...handlers
}: {
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  comments: PostComment[];
} & ListHandlers) {
  if (isLoading) return <p className={quietText}>Loading comments…</p>;
  if (isError) {
    return (
      <p className={quietText}>
        Couldn&apos;t load comments.{" "}
        <button
          type="button"
          onClick={onRetry}
          className="underline underline-offset-2 hover:text-[var(--color-community-ink)]"
        >
          Retry
        </button>
      </p>
    );
  }
  if (comments.length === 0) return <p className={quietText}>No comments yet. Be the first.</p>;
  return <CommentList comments={comments} {...handlers} />;
}

export function CommentThread({
  postId,
  viewerName = "You",
  isAdmin,
  canComment = true,
}: {
  postId: number;
  viewerName?: string;
  isAdmin: boolean;
  /** False when the viewer can read the post but must join its group to reply. */
  canComment?: boolean;
}) {
  const chat = useOpenConversation();
  const thread = useCommentThread(postId, viewerName);
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [reportId, setReportId] = useState<number | null>(null);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {canComment ? null : (
        <p className={quietText}>Join this group to comment.</p>
      )}
      <CommentComposer
        canComment={canComment}
        viewerName={viewerName}
        replying={replyTo != null}
        onCancelReply={() => setReplyTo(null)}
        pending={thread.pending}
        error={thread.error ?? chat.error}
        onPost={(text) => {
          thread.post(text, replyTo);
          setReplyTo(null);
        }}
      />

      <ThreadBody
        isLoading={thread.isLoading}
        isError={thread.isError}
        onRetry={thread.refetch}
        comments={thread.comments}
        isAdmin={isAdmin}
        pending={thread.pending}
        onReply={canComment ? setReplyTo : undefined}
        onLike={thread.like}
        onModerate={thread.moderate}
        onReport={setReportId}
        onMessage={chat.open}
      />

      <ReportDialog
        open={reportId != null}
        onOpenChange={(open) => {
          if (!open) setReportId(null);
        }}
        noun="comment"
        onSubmit={(reason) =>
          reportContent({
            targetType: "comment",
            targetId: reportId ?? 0,
            reason,
          })
        }
      />
    </div>
  );
}
