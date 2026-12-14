"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import type { FeedPost } from "@/lib/db/queries/community-posts";
import { POST_BODY_MAX, POST_TITLE_MAX } from "@/lib/community/post-input";
import { communityKeys } from "@/lib/community/query-keys";
import { COMMUNITY_TOPICS } from "@/lib/community/topics";
import { editOwnPost } from "@/app/(site)/dashboard/community/_actions/feed-actions";

const fieldClass =
  "w-full rounded-xl border border-[var(--color-community-edge)] px-3 text-[16px] outline-none focus:border-[var(--color-community-edge-strong)] sm:text-[15px]";

type Draft = { title: string; body: string; topic: string };

/** The editor starts from the post as it was when Edit was chosen; it remounts each time. */
function draftFrom(post: FeedPost): Draft {
  return { title: post.title ?? "", body: post.body, topic: post.topic ?? "" };
}

function TopicSelect({ value, onChange }: { value: string; onChange: (topic: string) => void }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label="Topic"
      className="h-9 rounded-lg border border-[var(--color-community-edge)] px-2 text-[16px]"
    >
      <option value="">No topic</option>
      {COMMUNITY_TOPICS.map((option) => (
        <option key={option.key} value={option.key}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/** Inline editor for the author's own post. Photos stay as posted. */
export function PostEditForm({
  post,
  onDone,
}: {
  post: FeedPost;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState(() => draftFrom(post));
  const [error, setError] = useState<string | null>(null);
  const isDiscussion = post.kind === "discussion";
  const update = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));

  const saveMutation = useMutation({
    mutationFn: async () => {
      const result = await editOwnPost({
        postId: post.id,
        title: draft.title,
        body: draft.body,
        topic: isDiscussion ? draft.topic || null : null,
      });
      if (!result.ok) throw new Error(result.error);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: communityKeys.feedRoot() });
      onDone();
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Could not save your changes."),
  });

  return (
    <form
      className="grid gap-2"
      action={() => {
        setError(null);
        saveMutation.mutate();
      }}
    >
      <input
        value={draft.title}
        onChange={(e) => update({ title: e.target.value })}
        placeholder={isDiscussion ? "Title" : "Title (optional)"}
        aria-label="Title"
        maxLength={POST_TITLE_MAX}
        required={isDiscussion}
        className={`${fieldClass} h-[38px] font-medium`}
      />
      <textarea
        value={draft.body}
        onChange={(e) => update({ body: e.target.value })}
        aria-label="Post"
        rows={4}
        maxLength={POST_BODY_MAX}
        className={`${fieldClass} resize-none py-3 leading-relaxed`}
      />
      {error ? (
        <p role="alert" className="text-[13px] text-red-700">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {isDiscussion ? (
          <TopicSelect value={draft.topic} onChange={(topic) => update({ topic })} />
        ) : null}
        <div className="ml-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onDone}
            className="text-[13px] text-[var(--color-community-muted)] hover:underline"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saveMutation.isPending}
            className="inline-flex h-8 items-center rounded-[10px] bg-[var(--color-community-blue)] px-3.5 text-[13px] font-semibold text-white disabled:opacity-50"
          >
            {saveMutation.isPending ? "Saving…" : "Save"}
          </button>
        </div>
      </div>
    </form>
  );
}
