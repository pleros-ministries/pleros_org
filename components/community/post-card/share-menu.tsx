"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CopyIcon, Repeat2Icon, SendIcon, Share2Icon } from "lucide-react";
import { Popover } from "@base-ui/react/popover";

import type { FeedPost } from "@/lib/db/queries/community-posts";
import { communityKeys } from "@/lib/community/query-keys";
import { sharePostToFeed } from "@/app/(site)/dashboard/community/_actions/feed-actions";

import {
  postShareLink,
  postShareText,
  telegramShareHref,
  whatsAppShareHref,
} from "./post-labels";

type ShareScope = "global" | "unit";

const menuItem =
  "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[var(--color-community-ink)] transition-colors hover:bg-[var(--color-community-canvas)]";
const menuIcon = "size-4 text-[var(--color-community-muted)]";

function ShareOptions({
  post,
  canRepost,
  onRepost,
  copied,
  onCopied,
}: {
  post: FeedPost;
  canRepost: boolean;
  onRepost: () => void;
  copied: boolean;
  onCopied: () => void;
}) {
  const link = postShareLink(post.id);
  const text = postShareText(post);

  function copy() {
    navigator.clipboard?.writeText(link).then(onCopied, () => {});
  }

  return (
    <div className="grid gap-0.5">
      {canRepost ? (
        <button type="button" onClick={onRepost} className={menuItem}>
          <Repeat2Icon className={menuIcon} strokeWidth={2} />
          Share to feed
        </button>
      ) : null}
      <button type="button" onClick={copy} className={menuItem}>
        <CopyIcon className={menuIcon} strokeWidth={2} />
        {copied ? "Link copied" : "Copy link"}
      </button>
      <a href={whatsAppShareHref(text, link)} target="_blank" rel="noreferrer" className={menuItem}>
        <SendIcon className={menuIcon} strokeWidth={2} />
        WhatsApp
      </a>
      <a href={telegramShareHref(text, link)} target="_blank" rel="noreferrer" className={menuItem}>
        <SendIcon className={menuIcon} strokeWidth={2} />
        Telegram
      </a>
    </div>
  );
}

function RepostForm({
  note,
  onNoteChange,
  scope,
  onScopeChange,
  viewerUnitName,
  pending,
  onSubmit,
}: {
  note: string;
  onNoteChange: (note: string) => void;
  scope: ShareScope;
  onScopeChange: (scope: ShareScope) => void;
  viewerUnitName: string | null;
  pending: boolean;
  onSubmit: () => void;
}) {
  return (
    <form className="grid gap-2 p-1" action={onSubmit}>
      <textarea
        value={note}
        onChange={(e) => onNoteChange(e.target.value)}
        placeholder="Say something about this…"
        aria-label="Your note"
        rows={3}
        className="rounded-lg border border-[var(--color-community-edge)] p-2 text-[16px]"
      />
      {viewerUnitName ? (
        <select
          aria-label="Share to"
          value={scope}
          onChange={(e) => onScopeChange(e.target.value as ShareScope)}
          className="h-9 rounded-lg border border-[var(--color-community-edge)] px-2 text-[16px]"
        >
          <option value="global">To the community</option>
          <option value="unit">To {viewerUnitName}</option>
        </select>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-8 items-center justify-center rounded-[10px] bg-[var(--color-community-blue)] px-3 text-[13px] font-semibold text-white disabled:opacity-50"
      >
        {pending ? "Sharing…" : "Share"}
      </button>
    </form>
  );
}

export function ShareMenu({
  post,
  viewerUnitName,
  canRepost,
  className = "",
}: {
  post: FeedPost;
  viewerUnitName: string | null;
  canRepost: boolean;
  className?: string;
}) {
  const queryClient = useQueryClient();
  const [mode, setMode] = useState<"menu" | "repost">("menu");
  const [note, setNote] = useState("");
  const [scope, setScope] = useState<ShareScope>("global");
  // Kept here, not in the options, so "Link copied" outlives a switch to the repost form.
  const [copied, setCopied] = useState(false);

  const shareMutation = useMutation({
    mutationFn: () =>
      sharePostToFeed({
        sourcePostId: post.sharedFrom?.id ?? post.id,
        scope,
        note,
      }),
    onSuccess: () => {
      setNote("");
      setMode("menu");
      queryClient.invalidateQueries({ queryKey: communityKeys.feedRoot() });
    },
  });

  return (
    <Popover.Root
      onOpenChange={(open) => {
        if (!open) {
          setMode("menu");
          setNote("");
        }
      }}
    >
      <Popover.Trigger className={className}>
        <Share2Icon className="size-4" strokeWidth={1.9} /> Share{post.shareCount > 0 ? ` · ${post.shareCount}` : ""}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} align="end">
          <Popover.Popup className="pleros-popover-motion z-50 w-64 rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white p-1 text-[13px] shadow-[0_8px_24px_rgb(37_43_51/12%)] outline-none">
            {mode === "menu" ? (
              <ShareOptions
                post={post}
                canRepost={canRepost}
                onRepost={() => setMode("repost")}
                copied={copied}
                onCopied={() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              />
            ) : (
              <RepostForm
                note={note}
                onNoteChange={setNote}
                scope={scope}
                onScopeChange={setScope}
                viewerUnitName={viewerUnitName}
                pending={shareMutation.isPending}
                onSubmit={() => shareMutation.mutate()}
              />
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
