"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";

import type { FeedPost } from "@/lib/db/queries/community-posts";
import type { FeedPage } from "@/lib/community/feed";
import { communityKeys } from "@/lib/community/query-keys";
import {
  deleteOwnPost,
  moderatePost,
  toggleCommunityReaction,
  togglePostPin,
} from "@/app/(site)/dashboard/community/_actions/feed-actions";

import { patchPostInFeeds, toggleLiked } from "./feed-cache";
import { postHomeHref } from "./post-labels";

/**
 * Like, pin, hide and delete for one post. Likes show at once across every
 * open feed and roll back if the save fails.
 */
export function usePostMutations(post: FeedPost, onOwnPage: boolean) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState<string | null>(null);
  const feedRoot = communityKeys.feedRoot();

  function invalidateFeed() {
    queryClient.invalidateQueries({ queryKey: feedRoot });
  }

  const reactionMutation = useMutation({
    mutationFn: () => toggleCommunityReaction(post.id),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: feedRoot });
      const prev = queryClient.getQueriesData<InfiniteData<FeedPage>>({
        queryKey: feedRoot,
      });
      patchPostInFeeds(queryClient, post.id, toggleLiked);
      return { prev };
    },
    onError: (_e, _v, context) => {
      for (const [key, data] of context?.prev ?? []) {
        queryClient.setQueryData(key, data);
      }
    },
    onSettled: invalidateFeed,
  });
  const moderateMutation = useMutation({
    mutationFn: (action: "hide" | "restore") =>
      moderatePost({ postId: post.id, action }),
    onSettled: invalidateFeed,
  });
  const pinMutation = useMutation({
    mutationFn: (pinned: boolean) => togglePostPin({ postId: post.id, pinned }),
    onSettled: invalidateFeed,
  });
  const deleteMutation = useMutation({
    mutationFn: async () => {
      const result = await deleteOwnPost(post.id);
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: () => {
      if (onOwnPage) router.push(postHomeHref(post));
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not delete the post."),
    onSettled: invalidateFeed,
  });

  return {
    notice,
    pending:
      reactionMutation.isPending ||
      moderateMutation.isPending ||
      pinMutation.isPending ||
      deleteMutation.isPending,
    like: () => reactionMutation.mutate(),
    togglePin: () => pinMutation.mutate(!post.pinned),
    hide: () => moderateMutation.mutate("hide"),
    remove: () => {
      if (window.confirm("Delete this post? This can't be undone.")) {
        setNotice(null);
        deleteMutation.mutate();
      }
    },
  };
}
