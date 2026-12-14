"use client";

import Link from "next/link";

import type { FeedPost } from "@/lib/db/queries/community-posts";

import { Avatar } from "../avatar";
import { postHref } from "./post-labels";

export function QuotedPost({ post }: { post: NonNullable<FeedPost["sharedFrom"]> }) {
  return (
    <Link
      href={postHref(post.id)}
      className="block rounded-[8px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-[#f6f7f9] px-3 py-2.5 transition-colors hover:border-[var(--color-community-edge-strong)]"
    >
      <div className="flex items-center gap-2">
        <Avatar name={post.authorName} size={20} />
        <p className="m-0 text-[12.5px] font-semibold text-[var(--color-community-ink)]">{post.authorName}</p>
      </div>
      <p className="m-0 mt-1.5 line-clamp-3 whitespace-pre-line text-[13px] leading-[19px] text-[#3a4049]">
        {post.body}
      </p>
      {post.images.length > 0 ? (
        <p className="m-0 mt-1 text-[11.5px] text-[var(--color-community-muted)]">
          {post.images.length} photo{post.images.length === 1 ? "" : "s"}
        </p>
      ) : null}
    </Link>
  );
}
