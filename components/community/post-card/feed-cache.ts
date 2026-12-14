import type { InfiniteData, QueryClient } from "@tanstack/react-query";

import type { FeedPost } from "@/lib/db/queries/community-posts";
import type { PostComment } from "@/lib/db/queries/community-comments";
import type { FeedPage } from "@/lib/community/feed";
import { communityKeys } from "@/lib/community/query-keys";

/** Applies `update` to one post in every open feed view (community or group, any sort). */
export function patchPostInFeeds(
  queryClient: QueryClient,
  postId: number,
  update: (post: FeedPost) => FeedPost,
) {
  queryClient.setQueriesData<InfiniteData<FeedPage>>(
    { queryKey: communityKeys.feedRoot() },
    (old) =>
      old
        ? {
            ...old,
            pages: old.pages.map((pg) => ({
              ...pg,
              posts: pg.posts.map((p) => (p.id === postId ? update(p) : p)),
            })),
          }
        : old,
  );
}

/** Flips a like on a post or comment and moves its count with it. */
export function toggleLiked<T extends { reactedByMe: boolean; reactionCount: number }>(item: T): T {
  return {
    ...item,
    reactedByMe: !item.reactedByMe,
    reactionCount: item.reactionCount + (item.reactedByMe ? -1 : 1),
  };
}

export async function fetchComments(postId: number): Promise<PostComment[]> {
  const res = await fetch(`/api/community/posts/${postId}/comments`, {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("Failed to load comments");
  const data = (await res.json()) as { comments: PostComment[] };
  return data.comments;
}

/** The comment shown at once while it saves, under the viewer's first name. */
export function optimisticComment(
  vars: { body: string; replyToId: number | null },
  viewerName: string,
): PostComment {
  return {
    id: -Date.now(),
    body: vars.body,
    authorName: viewerName.trim().split(/\s+/)[0] || "You",
    authorId: "optimistic",
    isMine: true,
    replyToId: vars.replyToId,
    createdAt: new Date().toISOString(),
    status: "visible",
    reactionCount: 0,
    reactedByMe: false,
    canModerate: false,
    messageUserId: null,
  };
}

/** Top-level comments in order, and each one's replies. */
export function groupReplies(comments: PostComment[]) {
  const topLevel = comments.filter((c) => c.replyToId == null);
  const repliesByParent = new Map<number, PostComment[]>();
  for (const c of comments) {
    if (c.replyToId != null) {
      repliesByParent.set(c.replyToId, [
        ...(repliesByParent.get(c.replyToId) ?? []),
        c,
      ]);
    }
  }
  return { topLevel, repliesByParent };
}
