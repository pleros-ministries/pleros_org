"use client";

import { useState } from "react";

import type {
  GroupDetail,
  GroupMemberView,
} from "@/lib/db/queries/community-groups";
import type { FeedPost } from "@/lib/db/queries/community-posts";

import { GroupTabs } from "../group-hero";
import { useGroupAction } from "../use-group-action";
import { AboutTab } from "./about-tab";
import { DiscussionsTab } from "./discussions-tab";
import { MembersTab } from "./members-tab";
import { groupMenuActions, memberMenuActions } from "./menu-actions";
import { GroupPageHero } from "./page-hero";
import { RequestsTab } from "./requests-tab";
import { groupTabs, type TabKey } from "./shared";

/**
 * One member-created group: its discussions, members, requests to join and
 * settings. What the viewer sees and can do comes from `detail.viewer`, which
 * the server computed from the group's privacy and their membership.
 */
export function CommunityGroupPage({
  detail,
  initialPosts,
  initialNextOffset,
  viewerName,
  isAdmin,
  postingBlocked,
}: {
  detail: GroupDetail;
  initialPosts: FeedPost[];
  initialNextOffset: number | null;
  viewerName: string;
  isAdmin: boolean;
  postingBlocked: boolean;
}) {
  const [tab, setTab] = useState<TabKey>("discussions");
  const [editing, setEditing] = useState(false);
  const { run, pending, error } = useGroupAction();

  const canEdit = detail.viewer.isOwner || isAdmin;
  const groupActions = groupMenuActions({
    groupId: detail.id,
    archived: detail.status === "archived",
    canEdit,
    onEdit: () => {
      setTab("about");
      setEditing(true);
    },
    run,
  });

  return (
    <div className="grid gap-4">
      <GroupPageHero
        detail={detail}
        groupActions={groupActions}
        pending={pending}
        run={run}
      />
      {error ? (
        <p role="alert" className="m-0 text-[13px] text-red-700">
          {error}
        </p>
      ) : null}
      <GroupTabs tabs={groupTabs(detail)} value={tab} onChange={setTab} />

      {tab === "discussions" ? (
        <DiscussionsTab
          detail={detail}
          initialPosts={initialPosts}
          initialNextOffset={initialNextOffset}
          viewerName={viewerName}
          postingBlocked={postingBlocked}
        />
      ) : null}

      {tab === "members" ? (
        <MembersTab
          detail={detail}
          memberActions={(member: GroupMemberView) =>
            memberMenuActions(member, canEdit, run)
          }
        />
      ) : null}

      {tab === "requests" ? (
        <RequestsTab requests={detail.requests} pending={pending} run={run} />
      ) : null}

      {tab === "about" ? (
        <AboutTab
          detail={detail}
          canEdit={canEdit}
          editing={editing}
          onEditingChange={setEditing}
        />
      ) : null}
    </div>
  );
}
