"use client";

import { HeartIcon, MessageCircleIcon } from "lucide-react";

import type { FeedPost } from "@/lib/db/queries/community-posts";

import { staysInGroup } from "./post-labels";
import { ShareMenu } from "./share-menu";

const actionButton =
  "inline-flex h-[34px] items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-[var(--color-community-muted)] transition-colors hover:bg-[var(--color-community-canvas)]";

/** One slim action row under a hairline: counts sit on their own buttons. */
export function PostActionBar({
  post,
  pending,
  onLike,
  onToggleComments,
  viewerUnitName,
  canRepost,
}: {
  post: FeedPost;
  pending: boolean;
  onLike: () => void;
  onToggleComments: () => void;
  viewerUnitName: string | null;
  canRepost: boolean;
}) {
  const reacted = post.reactedByMe;
  return (
    <>
      <div className="mx-3.5 border-t border-[var(--color-line,#e7e9ec)]" />
      <div className="flex items-center gap-0.5 px-1.5 py-1">
        <button
          type="button"
          disabled={pending}
          onClick={onLike}
          aria-pressed={reacted}
          aria-label={reacted ? "Unlike" : "Like"}
          className={`${actionButton} ${reacted ? "!text-[var(--color-community-blue)]" : ""}`}
        >
          <HeartIcon className="size-[17px]" strokeWidth={1.9} fill={reacted ? "currentColor" : "none"} />
          {post.reactionCount > 0 ? post.reactionCount : "Like"}
        </button>
        <button
          type="button"
          onClick={onToggleComments}
          aria-label={`Comments${post.commentCount ? `, ${post.commentCount}` : ""}`}
          className={actionButton}
        >
          <MessageCircleIcon className="size-[17px]" strokeWidth={1.9} />
          {post.commentCount > 0 ? post.commentCount : "Reply"}
        </button>
        {/* A post in a discipleship or member group has no Share. */}
        {staysInGroup(post) ? null : (
          <span className="ml-auto"><ShareMenu
            post={post}
            viewerUnitName={viewerUnitName}
            canRepost={canRepost}
            className={actionButton}
          /></span>
        )}
      </div>
    </>
  );
}
