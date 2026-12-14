import type { GroupDetail } from "@/lib/db/queries/community-groups";
import type { CommunityActionResult } from "@/lib/community/errors";

export type TabKey = "discussions" | "members" | "requests" | "about";

export type GroupTab = { key: TabKey; label: string; count?: number };

/** Runs a group server action through the page's one `useGroupAction`. */
export type RunGroupAction = (
  action: () => Promise<CommunityActionResult>,
  onDone?: () => void,
) => void;

export const card =
  "rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white ";

export const ROLE_LABEL = { owner: "Owner", moderator: "Moderator", member: null } as const;

/** Discussions, Members, Requests (managers of a private group only) and About. */
export function groupTabs(detail: GroupDetail): GroupTab[] {
  return [
    { key: "discussions", label: "Discussions" },
    { key: "members", label: "Members", count: detail.memberCount },
    ...(detail.viewer.canManage && detail.privacy === "private"
      ? [
          {
            key: "requests" as const,
            label: "Requests",
            count: detail.requests.length,
          },
        ]
      : []),
    { key: "about", label: "About" },
  ];
}

/** The hero's tag: ownership first, then the group's privacy. */
export function heroTag(detail: GroupDetail): string {
  if (detail.viewer.isOwner) return "You own this";
  return detail.privacy === "public" ? "Public" : "Private";
}

/** "3 members · Closed · What it's for" under the hero's title. */
export function heroMeta(detail: GroupDetail): string {
  const members = `${detail.memberCount} member${detail.memberCount === 1 ? "" : "s"}`;
  const closed = detail.status === "archived" ? " · Closed" : "";
  const description = detail.description ? ` · ${detail.description}` : "";
  return `${members}${closed}${description}`;
}
