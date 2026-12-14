"use client";

import Link from "next/link";
import { BadgeCheckIcon, PinIcon } from "lucide-react";

import type { FeedPost } from "@/lib/db/queries/community-posts";

import { ActionMenu, type MenuAction } from "../action-menu";
import { Avatar } from "../avatar";
import { PostBody } from "../post-body";
import { postHref, postMetaLine, staysInGroup } from "./post-labels";

function OfficialBadge({ label }: { label: string }) {
  return (
    <BadgeCheckIcon
      role="img"
      aria-label={label}
      className="size-[15px] shrink-0 fill-[var(--color-community-blue)] text-white"
      strokeWidth={2.2}
    >
      <title>{label}</title>
    </BadgeCheckIcon>
  );
}

/** "Pinned", then the author row: avatar, name (with a badge on official posts), the meta line and the options menu. */
export function PostHeader({
  post,
  menuActions,
}: {
  post: FeedPost;
  menuActions: MenuAction[];
}) {
  return (
    <>
      {post.pinned ? (
        <p className="-mb-1 flex items-center gap-1.5 text-[11.5px] font-medium text-[var(--color-community-muted)]">
          <PinIcon className="size-3" strokeWidth={2} /> Pinned
        </p>
      ) : null}
      {/* Official posts carry a verified badge beside the name; one quiet line
          under it: where it was posted, role, topic. */}
      <div className="flex items-center gap-2.5">
        <Avatar name={post.authorName} size={32} />
        <div className="min-w-0 flex-1">
          <p className="m-0 flex min-w-0 items-center gap-1 text-[13.5px] font-semibold leading-[18px] text-[var(--color-community-ink)]">
            <span className="truncate">{post.authorName}</span>
            {post.kind === "official" ? (
              <OfficialBadge label={staysInGroup(post) ? "Announcement" : "Official"} />
            ) : null}
          </p>
          <p className="m-0 mt-px truncate text-[11.5px] leading-[15px] text-[var(--color-community-muted)]">
            {postMetaLine(post)}
          </p>
        </div>
        <ActionMenu
          label="Post options"
          actions={menuActions}
          className="-mr-1.5 -mt-1"
        />
      </div>
    </>
  );
}

/** Title (a link to the post, except on its own page) and body. */
export function PostContent({ post, onOwnPage }: { post: FeedPost; onOwnPage: boolean }) {
  return (
    <>
      {post.title ? (
        <h2 className="-mb-1 font-[family-name:var(--font-dashboard-heading)] text-[16px] font-medium leading-[22px] tracking-[-0.01em] text-[var(--color-community-ink)]">
          {onOwnPage ? (
            post.title
          ) : (
            <Link href={postHref(post.id)} className="hover:underline">
              {post.title}
            </Link>
          )}
        </h2>
      ) : null}

      {post.body ? <PostBody body={post.body} expanded={onOwnPage} /> : null}
    </>
  );
}
