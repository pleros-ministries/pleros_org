"use client";

import { useState } from "react";

import { Avatar } from "../avatar";

/** The comment box. Hidden (not removed) for someone who must join the group first. */
export function CommentComposer({
  canComment,
  viewerName,
  replying,
  onCancelReply,
  pending,
  error,
  onPost,
}: {
  canComment: boolean;
  viewerName: string;
  replying: boolean;
  onCancelReply: () => void;
  pending: boolean;
  error: string | null;
  /** Called with the trimmed text; never with an empty comment. */
  onPost: (text: string) => void;
}) {
  const [body, setBody] = useState("");

  function submit() {
    const text = body.trim();
    if (!text) return;
    onPost(text);
    setBody("");
  }

  return (
    <form
      className={canComment ? "flex items-start gap-2" : "hidden"}
      action={() => submit()}
    >
      <Avatar name={viewerName} size={28} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        {replying ? (
          <p className="mb-1 text-[12px] text-[var(--color-community-muted)]">
            Replying ·{" "}
            <button
              type="button"
              onClick={onCancelReply}
              className="underline underline-offset-2"
            >
              cancel
            </button>
          </p>
        ) : null}
        <div className="flex min-w-0 items-end gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write a comment…"
            aria-label="Comment"
            rows={1}
            className="min-h-9 min-w-0 flex-1 resize-none rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white px-3 py-[7px] text-[16px] leading-[20px] outline-none"
          />
          <button
            type="submit"
            disabled={pending}
            className="inline-flex h-8 shrink-0 items-center rounded-[10px] bg-[var(--color-community-blue)] px-3.5 text-[13px] font-medium text-white disabled:opacity-50"
          >
            Post
          </button>
        </div>
        {error ? (
          <p role="alert" className="mt-1 text-[12px] text-red-700">
            {error}
          </p>
        ) : null}
      </div>
    </form>
  );
}
