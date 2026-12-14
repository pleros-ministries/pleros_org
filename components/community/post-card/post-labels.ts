import type { FeedPost, PostScope } from "@/lib/db/queries/community-posts";
import { topicLabel } from "@/lib/community/topics";

/** A post's own page. */
export function postHref(postId: number) {
  return `/dashboard/community/post/${postId}`;
}

/** Posts in a discipleship or member group stay inside that group: no Share, and "Announcement" for official ones. */
export function staysInGroup(post: FeedPost) {
  return post.scope === "discipleship" || post.scope === "group";
}

/** Where the post was made: its group's name, or "Community". */
export function scopeLabel(post: FeedPost): string {
  switch (post.scope) {
    case "discipleship":
      return post.discipleshipGroupName ?? "Discipleship group";
    case "group":
      return post.groupName ?? "Group";
    case "unit":
      return post.unitName ?? "Group";
    default:
      return "Community";
  }
}

const ROLE_LABELS: Record<PostScope, Record<FeedPost["authorKind"], string | null>> = {
  discipleship: { leader: "Discipler", member: "Disciple", ministry: "Disciple" },
  group: { leader: "Group admin", member: "Member", ministry: "Member" },
  unit: { leader: "Group leader", member: "Group member", ministry: null },
  global: { leader: "Leader", member: "Member", ministry: null },
};

/** The author's role where the post was made, or null for the ministry. */
export function roleLabel(post: FeedPost): string | null {
  return ROLE_LABELS[post.scope][post.authorKind];
}

/** The quiet line under the author: where it was posted, role, topic (never on official posts). */
export function postMetaLine(post: FeedPost): string {
  const topic = post.kind === "discussion" ? topicLabel(post.topic) : null;
  return [scopeLabel(post), roleLabel(post), post.kind === "official" ? null : topic]
    .filter(Boolean)
    .join(" · ");
}

/** Where a deleted post's own page sends you back to. */
export function postHomeHref(post: FeedPost): string {
  if (post.scope === "discipleship") {
    return post.discipleshipGroupId != null
      ? `/dashboard/community/discipleship/${post.discipleshipGroupId}?tab=discussion`
      : "/dashboard/community/discipleship";
  }
  if (post.scope === "group" && post.groupId != null) {
    return `/dashboard/community/groups/${post.groupId}`;
  }
  return "/dashboard/community";
}

/** "10:42 am · 10 Sept 2026", in Lagos time so server and browser agree. */
const timeFormat = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });
const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Lagos" });
export function postTimestamp(iso: string) {
  const at = new Date(iso);
  return `${timeFormat.format(at).replace(/\s/g, " ").toLowerCase()} · ${dateFormat.format(at)}`;
}

/** The full link to a post, for copying and sharing out. */
export function postShareLink(postId: number) {
  return typeof window !== "undefined"
    ? `${window.location.origin}${postHref(postId)}`
    : postHref(postId);
}

/** What goes with the link: the title, or the start of the body. */
export function postShareText(post: FeedPost) {
  return post.title ?? post.body.slice(0, 120);
}

export function whatsAppShareHref(text: string, link: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${text} ${link}`)}`;
}

export function telegramShareHref(text: string, link: string) {
  return `https://t.me/share/url?url=${encodeURIComponent(link)}&text=${encodeURIComponent(text)}`;
}
