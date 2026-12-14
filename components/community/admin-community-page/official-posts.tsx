"use client";

import type { AdminPost } from "@/lib/db/queries/community-posts";
import {
  moderatePost,
  publishGlobalPost,
  togglePostPinned,
} from "@/app/admin/_actions/community-actions";

import { GlobalPostComposer } from "./global-post-composer";
import type { RunAction } from "./helpers";
import { AdminSection, TextButton } from "./parts";

export function OfficialPostsSection({
  posts,
  pending,
  run,
}: {
  posts: AdminPost[];
  pending: boolean;
  run: RunAction;
}) {
  return (
    <AdminSection title="Official post" gap="gap-3">
      <GlobalPostComposer
        disabled={pending}
        onPublish={(input) =>
          run(() => publishGlobalPost(input), "Official post published.")
        }
      />
      {posts.length > 0 ? (
        <ul className="grid gap-2 border-t border-zinc-100 pt-3">
          {posts.map((post) => (
            <AdminPostRow key={post.id} post={post} pending={pending} run={run} />
          ))}
        </ul>
      ) : null}
    </AdminSection>
  );
}

function AdminPostRow({
  post,
  pending,
  run,
}: {
  post: AdminPost;
  pending: boolean;
  run: RunAction;
}) {
  const published = post.status === "published";
  return (
    <li className="grid gap-1 text-xs text-zinc-600">
      <div className="flex items-center gap-2">
        <span className="font-semibold text-zinc-900">
          {post.title ?? post.body.slice(0, 48)}
        </span>
        {post.pinned ? (
          <span className="text-[var(--color-brand-blue)]">pinned</span>
        ) : null}
        {!published ? (
          <span className="text-amber-700">{post.status}</span>
        ) : null}
      </div>
      <div className="flex gap-3">
        <TextButton
          disabled={pending}
          onClick={() =>
            run(
              () => togglePostPinned({ postId: post.id, pinned: !post.pinned }),
              post.pinned ? "Unpinned." : "Pinned.",
            )
          }
        >
          {post.pinned ? "Unpin" : "Pin"}
        </TextButton>
        <TextButton
          disabled={pending}
          onClick={() =>
            run(
              () =>
                moderatePost({
                  postId: post.id,
                  status: published ? "hidden" : "published",
                }),
              published ? "Hidden." : "Restored.",
            )
          }
        >
          {published ? "Hide" : "Restore"}
        </TextButton>
      </div>
    </li>
  );
}
