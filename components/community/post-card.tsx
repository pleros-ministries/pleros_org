"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
  type QueryClient,
} from "@tanstack/react-query";
import {
  CopyIcon,
  EyeOffIcon,
  FlagIcon,
  BadgeCheckIcon,
  MessageCircleIcon,
  PencilIcon,
  PinIcon,
  Repeat2Icon,
  SendIcon,
  Share2Icon,
  ChevronUpIcon,
  HeartIcon,
  Trash2Icon,
} from "lucide-react";
import { Popover } from "@base-ui/react/popover";

import type { FeedPost, PostImage } from "@/lib/db/queries/community-posts";
import type { PostComment } from "@/lib/db/queries/community-comments";
import type { FeedPage } from "@/lib/community/feed";
import { POST_BODY_MAX, POST_TITLE_MAX } from "@/lib/community/post-input";
import { communityKeys } from "@/lib/community/query-keys";
import { relativeTime } from "@/lib/community/time";
import { COMMUNITY_TOPICS, topicLabel } from "@/lib/community/topics";
import {
  commentOnPost,
  deleteOwnPost,
  editOwnPost,
  moderateComment,
  moderatePost,
  reportContent,
  sharePostToFeed,
  toggleCommentLike,
  toggleCommunityReaction,
  togglePostPin,
} from "@/app/(site)/dashboard/community/_actions/feed-actions";

import { ActionMenu, type MenuAction } from "./action-menu";
import { Avatar } from "./avatar";
import { ImageLightbox } from "./image-lightbox";
import { useOpenConversation } from "./messages/use-open-conversation";
import { PostBody } from "./post-body";
import { ReportDialog } from "./report-dialog";

function ImageGrid({
  images,
  onOpen,
}: {
  images: PostImage[];
  onOpen: (src: string) => void;
}) {
  if (images.length === 0) return null;
  const three = images.length === 3;
  return (
    <div
      className={`grid gap-1 overflow-hidden rounded-xl ${
        images.length === 1
          ? "grid-cols-1"
          : three
            ? "h-96 grid-cols-2 grid-rows-2"
            : "grid-cols-2"
      }`}
    >
      {images.map((img, i) => (
        <button
          key={img.key}
          type="button"
          aria-label={images.length === 1 ? "Open photo" : `Open photo ${i + 1} of ${images.length}`}
          onClick={() => onOpen(img.url)}
          className={`relative block ${three ? "h-full" : ""} ${
            three && i === 0 ? "row-span-2" : ""
          }`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.url}
            alt=""
            loading="lazy"
            className={`w-full object-cover ${
              three ? "h-full" : "h-full max-h-[28rem]"
            }`}
          />
        </button>
      ))}
    </div>
  );
}

/** "10:42 am · 10 Sept 2026", in Lagos time so server and browser agree. */
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
function postTimestamp(iso: string) {
  const at = new Date(iso);
  return `${timeFormat.format(at).replace(/\s/g, " ").toLowerCase()} · ${dateFormat.format(at)}`;
}

function QuotedPost({ post }: { post: NonNullable<FeedPost["sharedFrom"]> }) {
  return (
    <Link
      href={`/dashboard/community/post/${post.id}`}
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

/** Applies `update` to one post in every open feed view (community or group, any sort). */
function patchPostInFeeds(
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

/** Inline editor for the author's own post. Photos stay as posted. */
function PostEditForm({
  post,
  onDone,
}: {
  post: FeedPost;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState(post.title ?? "");
  const [body, setBody] = useState(post.body);
  const [topic, setTopic] = useState(post.topic ?? "");
  const [error, setError] = useState<string | null>(null);
  const isDiscussion = post.kind === "discussion";

  const saveMutation = useMutation({
    mutationFn: async () => {
      const result = await editOwnPost({
        postId: post.id,
        title,
        body,
        topic: isDiscussion ? topic || null : null,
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

  const fieldClass =
    "w-full rounded-xl border border-[var(--color-community-edge)] px-3 text-[16px] outline-none focus:border-[var(--color-community-edge-strong)] sm:text-[15px]";

  return (
    <form
      className="grid gap-2"
      action={() => {
        setError(null);
        saveMutation.mutate();
      }}
    >
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={isDiscussion ? "Title" : "Title (optional)"}
        aria-label="Title"
        maxLength={POST_TITLE_MAX}
        required={isDiscussion}
        className={`${fieldClass} h-[38px] font-medium`}
      />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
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
          <select
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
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
  const router = useRouter();
  const queryClient = useQueryClient();
  const chat = useOpenConversation();
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [showComments, setShowComments] = useState(startExpanded);
  const [editing, setEditing] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const reacted = post.reactedByMe;
  const reactionCount = post.reactionCount;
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
      patchPostInFeeds(queryClient, post.id, (p) => ({
        ...p,
        reactedByMe: !p.reactedByMe,
        reactionCount: p.reactionCount + (p.reactedByMe ? -1 : 1),
      }));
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
      if (startExpanded) {
        router.push(
          post.scope === "discipleship"
            ? post.discipleshipGroupId != null ? `/dashboard/community/discipleship/${post.discipleshipGroupId}?tab=discussion` : "/dashboard/community/discipleship"
            : post.scope === "group" && post.groupId != null
              ? `/dashboard/community/groups/${post.groupId}`
              : "/dashboard/community",
        );
      }
    },
    onError: (e) =>
      setNotice(e instanceof Error ? e.message : "Could not delete the post."),
    onSettled: invalidateFeed,
  });

  const pending =
    reactionMutation.isPending ||
    moderateMutation.isPending ||
    pinMutation.isPending ||
    deleteMutation.isPending;

  function like() {
    reactionMutation.mutate();
  }

  const isUnit = post.scope === "unit";
  const isDiscipleship = post.scope === "discipleship";
  const isMemberGroup = post.scope === "group";
  // Posts in a discipleship or member group stay inside that group.
  const staysInGroup = isDiscipleship || isMemberGroup;
  const scopeLabel = isDiscipleship
    ? (post.discipleshipGroupName ?? "Discipleship group")
    : isMemberGroup
      ? (post.groupName ?? "Group")
      : isUnit
        ? (post.unitName ?? "Group")
        : "Community";
  const roleLabel = isDiscipleship
    ? post.authorKind === "leader"
      ? "Discipler"
      : "Disciple"
    : isMemberGroup
      ? post.authorKind === "leader"
        ? "Group admin"
        : "Member"
      : post.authorKind === "leader"
      ? isUnit
        ? "Group leader"
        : "Leader"
      : post.authorKind === "member"
        ? isUnit
          ? "Group member"
          : "Member"
        : null;
  const topic = post.kind === "discussion" ? topicLabel(post.topic) : null;

  const menuActions: MenuAction[] = [];
  if (post.messageUserId) {
    const authorId = post.messageUserId;
    menuActions.push({
      key: "message",
      label: `Message ${post.authorName}`,
      icon: MessageCircleIcon,
      onSelect: () => chat.open(authorId),
    });
  }
  if (post.isMine) {
    menuActions.push(
      {
        key: "edit",
        label: "Edit post",
        icon: PencilIcon,
        onSelect: () => setEditing(true),
      },
      {
        key: "delete",
        label: "Delete post",
        icon: Trash2Icon,
        danger: true,
        onSelect: () => {
          if (window.confirm("Delete this post? This can't be undone.")) {
            setNotice(null);
            deleteMutation.mutate();
          }
        },
      },
    );
  }
  if (post.canManage) {
    menuActions.push(
      {
        key: "pin",
        label: post.pinned ? "Unpin" : "Pin to top",
        icon: PinIcon,
        onSelect: () => pinMutation.mutate(!post.pinned),
      },
      {
        key: "hide",
        label: "Hide post",
        icon: EyeOffIcon,
        onSelect: () => moderateMutation.mutate("hide"),
      },
    );
  }
  if (!post.isMine) {
    menuActions.push({
      key: "report",
      label: "Report post",
      icon: FlagIcon,
      onSelect: () => setReporting(true),
    });
  }

  const actionButton =
    "inline-flex h-[34px] items-center gap-1.5 rounded-lg px-2 text-[13px] font-medium text-[var(--color-community-muted)] transition-colors hover:bg-[var(--color-community-canvas)]";
  const alertText = notice ?? chat.error;

  return (
    <article
      className="rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white"
    >
      <div className="grid grid-cols-[minmax(0,1fr)] gap-2.5 px-3.5 pt-3.5">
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
                <BadgeCheckIcon
                  role="img"
                  aria-label={staysInGroup ? "Announcement" : "Official"}
                  className="size-[15px] shrink-0 fill-[var(--color-community-blue)] text-white"
                  strokeWidth={2.2}
                >
                  <title>{staysInGroup ? "Announcement" : "Official"}</title>
                </BadgeCheckIcon>
              ) : null}
            </p>
            <p className="m-0 mt-px truncate text-[11.5px] leading-[15px] text-[var(--color-community-muted)]">
              {[scopeLabel, roleLabel, post.kind === "official" ? null : topic].filter(Boolean).join(" · ")}
            </p>
          </div>
          <ActionMenu
            label="Post options"
            actions={menuActions}
            className="-mr-1.5 -mt-1"
          />
        </div>

        {alertText ? (
          <p role="alert" className="text-[13px] text-red-700">
            {alertText}
          </p>
        ) : null}

        {editing ? (
          <PostEditForm post={post} onDone={() => setEditing(false)} />
        ) : (
          <>
            {post.title ? (
              <h2 className="-mb-1 font-[family-name:var(--font-dashboard-heading)] text-[16px] font-medium leading-[22px] tracking-[-0.01em] text-[var(--color-community-ink)]">
                {startExpanded ? (
                  post.title
                ) : (
                  <Link
                    href={`/dashboard/community/post/${post.id}`}
                    className="hover:underline"
                  >
                    {post.title}
                  </Link>
                )}
              </h2>
            ) : null}

            {post.body ? (
              <PostBody body={post.body} expanded={startExpanded} />
            ) : null}
          </>
        )}

        <ImageGrid images={post.images} onOpen={setLightbox} />

        {post.sharedFrom ? <QuotedPost post={post.sharedFrom} /> : null}

        {/* Date sits at the foot of the post, above the actions (Twitter-style). */}
        <time dateTime={post.lastActivityAt} className="mt-1 block pb-2.5 text-[11.5px] leading-[15px] text-[var(--color-community-muted)]">
          {postTimestamp(post.lastActivityAt)}
        </time>

      </div>

      {/* One slim action row under a hairline: counts sit on their own buttons. */}
      <div className="mx-3.5 border-t border-[var(--color-line,#e7e9ec)]" />
      <div className="flex items-center gap-0.5 px-1.5 py-1">
        <button
          type="button"
          disabled={pending}
          onClick={like}
          aria-pressed={reacted}
          aria-label={reacted ? "Unlike" : "Like"}
          className={`${actionButton} ${reacted ? "!text-[var(--color-community-blue)]" : ""}`}
        >
          <HeartIcon className="size-[17px]" strokeWidth={1.9} fill={reacted ? "currentColor" : "none"} />
          {reactionCount > 0 ? reactionCount : "Like"}
        </button>
        <button
          type="button"
          onClick={() => setShowComments((v) => !v)}
          aria-label={`Comments${post.commentCount ? `, ${post.commentCount}` : ""}`}
          className={actionButton}
        >
          <MessageCircleIcon className="size-[17px]" strokeWidth={1.9} />
          {post.commentCount > 0 ? post.commentCount : "Reply"}
        </button>
        {/* A post in a discipleship or member group has no Share. */}
        {staysInGroup ? null : (
          <span className="ml-auto"><ShareMenu
            post={post}
            viewerUnitName={viewerUnitName}
            canRepost={canRepost}
            onShared={invalidateFeed}
            className={actionButton}
          /></span>
        )}
      </div>

      {showComments ? (
        <div className="border-t border-[var(--color-community-edge)] bg-white px-3.5 py-3.5">
          <CommentThread
            postId={post.id}
            viewerName={viewerName}
            isAdmin={isAdmin}
            canComment={post.canComment}
          />
          {startExpanded ? null : (
            <button
              type="button"
              onClick={() => setShowComments(false)}
              className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1 rounded-[10px] text-[12.5px] font-medium text-[var(--color-community-muted)] transition-colors hover:bg-[var(--color-community-canvas)]"
            >
              <ChevronUpIcon className="size-3.5" strokeWidth={2.2} />
              Hide comments
            </button>
          )}
        </div>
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

function ShareMenu({
  post,
  viewerUnitName,
  canRepost,
  onShared,
  className = "",
}: {
  post: FeedPost;
  viewerUnitName: string | null;
  canRepost: boolean;
  onShared: () => void;
  className?: string;
}) {
  const [mode, setMode] = useState<"menu" | "repost">("menu");
  const [note, setNote] = useState("");
  const [scope, setScope] = useState<"global" | "unit">("global");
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
      onShared();
    },
  });
  const pending = shareMutation.isPending;

  const link =
    typeof window !== "undefined"
      ? `${window.location.origin}/dashboard/community/post/${post.id}`
      : `/dashboard/community/post/${post.id}`;
  const text = post.title ?? post.body.slice(0, 120);

  function copy() {
    navigator.clipboard?.writeText(link).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      () => {},
    );
  }

  const menuItem =
    "flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[var(--color-community-ink)] transition-colors hover:bg-[var(--color-community-canvas)]";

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
              <div className="grid gap-0.5">
                {canRepost ? (
                  <button
                    type="button"
                    onClick={() => setMode("repost")}
                    className={menuItem}
                  >
                    <Repeat2Icon
                      className="size-4 text-[var(--color-community-muted)]"
                      strokeWidth={2}
                    />
                    Share to feed
                  </button>
                ) : null}
                <button type="button" onClick={copy} className={menuItem}>
                  <CopyIcon className="size-4 text-[var(--color-community-muted)]" strokeWidth={2} />
                  {copied ? "Link copied" : "Copy link"}
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={menuItem}
                >
                  <SendIcon className="size-4 text-[var(--color-community-muted)]" strokeWidth={2} />
                  WhatsApp
                </a>
                <a
                  href={`https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`}
                  target="_blank"
                  rel="noreferrer"
                  className={menuItem}
                >
                  <SendIcon className="size-4 text-[var(--color-community-muted)]" strokeWidth={2} />
                  Telegram
                </a>
              </div>
            ) : (
              <form
                className="grid gap-2 p-1"
                action={() => shareMutation.mutate()}
              >
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Say something about this…"
                  aria-label="Your note"
                  rows={3}
                  className="rounded-lg border border-[var(--color-community-edge)] p-2 text-[16px]"
                />
                {viewerUnitName ? (
                  <select
                    aria-label="Share to"
                    value={scope}
                    onChange={(e) =>
                      setScope(e.target.value as "global" | "unit")
                    }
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
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}

async function fetchComments(postId: number): Promise<PostComment[]> {
  const res = await fetch(`/api/community/posts/${postId}/comments`, {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("Failed to load comments");
  const data = (await res.json()) as { comments: PostComment[] };
  return data.comments;
}

export function CommentThread({
  postId,
  viewerName = "You",
  isAdmin,
  canComment = true,
}: {
  postId: number;
  viewerName?: string;
  isAdmin: boolean;
  /** False when the viewer can read the post but must join its group to reply. */
  canComment?: boolean;
}) {
  const queryClient = useQueryClient();
  const chat = useOpenConversation();
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<number | null>(null);
  const [reportId, setReportId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const commentsKey = communityKeys.comments(postId);

  const {
    data: comments = [],
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: commentsKey,
    queryFn: () => fetchComments(postId),
    refetchInterval: 20_000,
  });

  function patch(next: (list: PostComment[]) => PostComment[]) {
    queryClient.setQueryData<PostComment[]>(commentsKey, (old) =>
      next(old ?? []),
    );
  }
  function invalidateThread() {
    queryClient.invalidateQueries({ queryKey: commentsKey });
  }
  function invalidateFeed() {
    queryClient.invalidateQueries({ queryKey: communityKeys.feedRoot() });
  }

  const commentMutation = useMutation({
    mutationFn: (vars: { body: string; replyToId: number | null }) =>
      commentOnPost({ postId, body: vars.body, replyToId: vars.replyToId }),
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: commentsKey });
      const prev = queryClient.getQueryData<PostComment[]>(commentsKey);
      const optimistic: PostComment = {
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
      patch((list) => [...list, optimistic]);
      return { prev };
    },
    onError: (_e, _v, context) => {
      if (context?.prev) queryClient.setQueryData(commentsKey, context.prev);
      setError("Could not post your comment. Try again.");
    },
    onSuccess: () => setError(null),
    onSettled: () => {
      invalidateThread();
      invalidateFeed();
    },
  });

  const likeMutation = useMutation({
    mutationFn: (commentId: number) => toggleCommentLike(commentId),
    onMutate: async (commentId) => {
      await queryClient.cancelQueries({ queryKey: commentsKey });
      const prev = queryClient.getQueryData<PostComment[]>(commentsKey);
      patch((list) =>
        list.map((c) =>
          c.id === commentId
            ? {
                ...c,
                reactedByMe: !c.reactedByMe,
                reactionCount: c.reactionCount + (c.reactedByMe ? -1 : 1),
              }
            : c,
        ),
      );
      return { prev };
    },
    onError: (_e, _v, context) => {
      if (context?.prev) queryClient.setQueryData(commentsKey, context.prev);
    },
    onSettled: invalidateThread,
  });

  const moderateMutation = useMutation({
    mutationFn: (vars: { commentId: number; action: "hide" | "restore" }) =>
      moderateComment(vars),
    onMutate: async (vars) => {
      if (vars.action !== "hide") return { prev: undefined };
      await queryClient.cancelQueries({ queryKey: commentsKey });
      const prev = queryClient.getQueryData<PostComment[]>(commentsKey);
      patch((list) =>
        list.map((c) =>
          c.id === vars.commentId
            ? { ...c, body: null, status: "hidden" as const }
            : c,
        ),
      );
      return { prev };
    },
    onError: (_e, _v, context) => {
      if (context?.prev) queryClient.setQueryData(commentsKey, context.prev);
    },
    onSettled: () => {
      invalidateThread();
      invalidateFeed();
    },
  });

  const pending =
    commentMutation.isPending ||
    likeMutation.isPending ||
    moderateMutation.isPending;

  function submit() {
    const text = body.trim();
    if (!text) return;
    setError(null);
    commentMutation.mutate({ body: text, replyToId: replyTo });
    setBody("");
    setReplyTo(null);
  }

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

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      {canComment ? null : (
        <p className="text-[12px] text-[var(--color-community-muted)]">Join this group to comment.</p>
      )}
      <form
        className={canComment ? "flex items-start gap-2" : "hidden"}
        action={() => submit()}
      >
        <Avatar name={viewerName} size={28} className="mt-0.5" />
        <div className="min-w-0 flex-1">
          {replyTo != null ? (
            <p className="mb-1 text-[12px] text-[var(--color-community-muted)]">
              Replying ·{" "}
              <button
                type="button"
                onClick={() => setReplyTo(null)}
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
          {error ?? chat.error ? (
            <p role="alert" className="mt-1 text-[12px] text-red-700">
              {error ?? chat.error}
            </p>
          ) : null}
        </div>
      </form>

      {isLoading ? (
        <p className="text-[12px] text-[var(--color-community-muted)]">Loading comments…</p>
      ) : isError ? (
        <p className="text-[12px] text-[var(--color-community-muted)]">
          Couldn&apos;t load comments.{" "}
          <button
            type="button"
            onClick={() => refetch()}
            className="underline underline-offset-2 hover:text-[var(--color-community-ink)]"
          >
            Retry
          </button>
        </p>
      ) : comments.length === 0 ? (
        <p className="text-[12px] text-[var(--color-community-muted)]">No comments yet. Be the first.</p>
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {topLevel.map((comment) => (
            <li key={comment.id} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
              <CommentRow
                comment={comment}
                isAdmin={isAdmin}
                pending={pending}
                onReply={canComment ? () => setReplyTo(comment.id) : undefined}
                onLike={() => likeMutation.mutate(comment.id)}
                onModerate={(action) =>
                  moderateMutation.mutate({ commentId: comment.id, action })
                }
                onReport={() => setReportId(comment.id)}
                onMessage={chat.open}
              />
              {(repliesByParent.get(comment.id) ?? []).map((reply) => (
                <div key={reply.id} className="ml-9 min-w-0">
                  <CommentRow
                    comment={reply}
                    isAdmin={isAdmin}
                    pending={pending}
                    onLike={() => likeMutation.mutate(reply.id)}
                    onModerate={(action) =>
                      moderateMutation.mutate({ commentId: reply.id, action })
                    }
                    onReport={() => setReportId(reply.id)}
                    onMessage={chat.open}
                  />
                </div>
              ))}
            </li>
          ))}
        </ul>
      )}

      <ReportDialog
        open={reportId != null}
        onOpenChange={(open) => {
          if (!open) setReportId(null);
        }}
        noun="comment"
        onSubmit={(reason) =>
          reportContent({
            targetType: "comment",
            targetId: reportId ?? 0,
            reason,
          })
        }
      />
    </div>
  );
}

function CommentRow({
  comment,
  isAdmin,
  pending,
  onReply,
  onLike,
  onModerate,
  onReport,
  onMessage,
}: {
  comment: PostComment;
  isAdmin: boolean;
  pending: boolean;
  onReply?: () => void;
  onLike: () => void;
  onModerate: (action: "hide" | "restore") => void;
  onReport: () => void;
  onMessage: (userId: string) => void;
}) {
  const canModerate = comment.canModerate || isAdmin;
  return (
    <div className="flex min-w-0 items-start gap-2">
      <Avatar name={comment.authorName} size={28} />
      <div className="min-w-0 flex-1">
        {comment.body == null ? (
          <p className="rounded-[10px] bg-[var(--color-community-canvas)] px-3 py-2 text-[13.5px] italic text-[var(--color-community-muted)]">
            This comment was hidden.
          </p>
        ) : (
          <div className="inline-block max-w-full rounded-[10px] bg-[#f6f7f9] px-3 py-2">
            <p className="text-[12.5px] font-semibold text-[var(--color-community-ink)]">
              {comment.authorName}
            </p>
            <p className="whitespace-pre-line break-words text-[12.5px] leading-[18px] text-[var(--color-community-ink)]">
              {comment.body}
            </p>
          </div>
        )}
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 pl-3 text-[11.5px] text-[var(--color-community-muted)]">
          <button
            type="button"
            disabled={pending}
            onClick={onLike}
            aria-pressed={comment.reactedByMe}
            className={
              comment.reactedByMe
                ? "font-medium text-[var(--color-community-blue)]"
                : "hover:underline"
            }
          >
            Like{comment.reactionCount > 0 ? ` (${comment.reactionCount})` : ""}
          </button>
          {onReply ? (
            <button type="button" onClick={onReply} className="hover:underline">
              Reply
            </button>
          ) : null}
          <span className="text-[var(--color-community-muted)]">
            {relativeTime(comment.createdAt)}
          </span>
          {comment.messageUserId ? (
            <button
              type="button"
              onClick={() => onMessage(comment.messageUserId!)}
              className="hover:underline"
            >
              Message
            </button>
          ) : null}
          {!comment.isMine && comment.body != null && comment.id > 0 ? (
            <button type="button" onClick={onReport} className="hover:underline">
              Report
            </button>
          ) : null}
          {canModerate && comment.body != null ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => onModerate("hide")}
              className="text-red-700 hover:underline"
            >
              Hide
            </button>
          ) : null}
          {canModerate && comment.body == null ? (
            <button
              type="button"
              disabled={pending}
              onClick={() => onModerate("restore")}
              className="text-[var(--color-community-blue)] hover:underline"
            >
              Restore
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
