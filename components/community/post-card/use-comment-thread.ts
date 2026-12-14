"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { PostComment } from "@/lib/db/queries/community-comments";
import { communityKeys } from "@/lib/community/query-keys";
import {
  commentOnPost,
  moderateComment,
  toggleCommentLike,
} from "@/app/(site)/dashboard/community/_actions/feed-actions";

import { fetchComments, optimisticComment, toggleLiked } from "./feed-cache";

type ModerateAction = "hide" | "restore";

/**
 * A post's comments, refreshed every 20 seconds, with optimistic comment, like
 * and hide that roll back if the save fails.
 */
export function useCommentThread(postId: number, viewerName: string) {
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const commentsKey = communityKeys.comments(postId);

  const query = useQuery({
    queryKey: commentsKey,
    queryFn: () => fetchComments(postId),
    refetchInterval: 20_000,
  });

  function patch(next: (list: PostComment[]) => PostComment[]) {
    queryClient.setQueryData<PostComment[]>(commentsKey, (old) =>
      next(old ?? []),
    );
  }
  /** Cancels in-flight reads, applies `next`, and returns what to roll back to. */
  async function optimistic(next: (list: PostComment[]) => PostComment[]) {
    await queryClient.cancelQueries({ queryKey: commentsKey });
    const prev = queryClient.getQueryData<PostComment[]>(commentsKey);
    patch(next);
    return { prev };
  }
  function rollback(context: { prev?: PostComment[] } | undefined) {
    if (context?.prev) queryClient.setQueryData(commentsKey, context.prev);
  }
  function invalidateThread() {
    queryClient.invalidateQueries({ queryKey: commentsKey });
  }
  function invalidateThreadAndFeed() {
    invalidateThread();
    queryClient.invalidateQueries({ queryKey: communityKeys.feedRoot() });
  }

  const commentMutation = useMutation({
    mutationFn: (vars: { body: string; replyToId: number | null }) =>
      commentOnPost({ postId, body: vars.body, replyToId: vars.replyToId }),
    onMutate: (vars) =>
      optimistic((list) => [...list, optimisticComment(vars, viewerName)]),
    onError: (_e, _v, context) => {
      rollback(context);
      setError("Could not post your comment. Try again.");
    },
    onSuccess: () => setError(null),
    onSettled: invalidateThreadAndFeed,
  });

  const likeMutation = useMutation({
    mutationFn: (commentId: number) => toggleCommentLike(commentId),
    onMutate: (commentId) =>
      optimistic((list) => list.map((c) => (c.id === commentId ? toggleLiked(c) : c))),
    onError: (_e, _v, context) => rollback(context),
    onSettled: invalidateThread,
  });

  const moderateMutation = useMutation({
    mutationFn: (vars: { commentId: number; action: ModerateAction }) =>
      moderateComment(vars),
    onMutate: async (vars) => {
      if (vars.action !== "hide") return { prev: undefined };
      return optimistic((list) =>
        list.map((c) =>
          c.id === vars.commentId
            ? { ...c, body: null, status: "hidden" as const }
            : c,
        ),
      );
    },
    onError: (_e, _v, context) => rollback(context),
    onSettled: invalidateThreadAndFeed,
  });

  return {
    comments: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: () => query.refetch(),
    error,
    pending:
      commentMutation.isPending ||
      likeMutation.isPending ||
      moderateMutation.isPending,
    post: (body: string, replyToId: number | null) => {
      setError(null);
      commentMutation.mutate({ body, replyToId });
    },
    like: (commentId: number) => likeMutation.mutate(commentId),
    moderate: (commentId: number, action: ModerateAction) =>
      moderateMutation.mutate({ commentId, action }),
  };
}
