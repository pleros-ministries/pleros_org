"use client";

import { useState } from "react";
import { ChevronUpIcon } from "lucide-react";

import type { FeedPost } from "@/lib/db/queries/community-posts";
import { reportContent } from "@/app/(site)/dashboard/community/_actions/feed-actions";

import { ImageLightbox } from "../image-lightbox";
import { useOpenConversation } from "../messages/use-open-conversation";
import { ReportDialog } from "../report-dialog";
import { CommentThread } from "./comment-thread";
import { ImageGrid } from "./image-grid";
import { PostActionBar } from "./post-action-bar";
import { PostEditForm } from "./post-edit-form";
import { PostContent, PostHeader } from "./post-header";
import { postMenuActions } from "./post-menu";
import { postTimestamp } from "./post-labels";
import { QuotedPost } from "./quoted-post";
import { usePostMutations } from "./use-post-mutations";

function PostComments({
  post,
  viewerName,
  isAdmin,
  onOwnPage,
  onHide,
}: {
  post: FeedPost;
  viewerName: string;
  isAdmin: boolean;
  onOwnPage: boolean;
  onHide: () => void;
}) {
  return (
    <div className="border-t border-[var(--color-community-edge)] bg-white px-3.5 py-3.5">
      <CommentThread
        postId={post.id}
        viewerName={viewerName}
        isAdmin={isAdmin}
        canComment={post.canComment}
      />
      {onOwnPage ? null : (
        <button
          type="button"
          onClick={onHide}
          className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1 rounded-[10px] text-[12.5px] font-medium text-[var(--color-community-muted)] transition-colors hover:bg-[var(--color-community-canvas)]"
        >
          <ChevronUpIcon className="size-3.5" strokeWidth={2.2} />
          Hide comments
        </button>
      )}
    </div>
  );
}

export function PostCard({
  post,
  viewerName = "You",
  viewerUnitName,
  canRepost = false,
  isAdmin,
  startExpanded = false,
}: {
  post: FeedPost;
  viewerName?: string;
  viewerUnitName: string | null;
  /** Leaders and admins can repost into the feed. */
  canRepost?: boolean;
  isAdmin: boolean;
  startExpanded?: boolean;
}) {
  const chat = useOpenConversation();
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [showComments, setShowComments] = useState(startExpanded);
  const [editing, setEditing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const mutations = usePostMutations(post, startExpanded);

  const menuActions = postMenuActions(post, {
    message: chat.open,
    edit: () => setEditing(true),
    remove: mutations.remove,
    togglePin: mutations.togglePin,
    hide: mutations.hide,
    report: () => setReporting(true),
  });
  const alertText = mutations.notice ?? chat.error;

  return (
    <article
      className="rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 px-3.5 pt-3.5">
        <PostHeader post={post} menuActions={menuActions} />

        {alertText ? (
          <p role="alert" className="text-[13px] text-red-700">
            {alertText}
          </p>
        ) : null}

        {editing ? (
          <PostEditForm post={post} onDone={() => setEditing(false)} />
        ) : (
          <PostContent post={post} onOwnPage={startExpanded} />
        )}

        <ImageGrid images={post.images} onOpen={setLightbox} />

        {post.sharedFrom ? <QuotedPost post={post.sharedFrom} /> : null}

        {/* Date sits at the foot of the post, above the actions (Twitter-style). */}
        <time dateTime={post.lastActivityAt} className="mt-1 block pb-2.5 text-[11.5px] leading-[15px] text-[var(--color-community-muted)]">
          {postTimestamp(post.lastActivityAt)}
        </time>

      </div>

      <PostActionBar
        post={post}
        pending={mutations.pending}
        onLike={mutations.like}
        onToggleComments={() => setShowComments((v) => !v)}
        viewerUnitName={viewerUnitName}
        canRepost={canRepost}
      />

      {showComments ? (
        <PostComments
          post={post}
          viewerName={viewerName}
          isAdmin={isAdmin}
          onOwnPage={startExpanded}
          onHide={() => setShowComments(false)}
        />
      ) : null}

      {lightbox ? (
        <ImageLightbox
          src={lightbox}
          alt="Post image"
          onClose={() => setLightbox(null)}
        />
      ) : null}

      <ReportDialog
        open={reporting}
        onOpenChange={setReporting}
        noun="post"
        onSubmit={(reason) =>
          reportContent({ targetType: "post", targetId: post.id, reason })
        }
      />
    </article>
  );
}
