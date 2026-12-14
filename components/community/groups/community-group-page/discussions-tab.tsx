"use client";

import type { GroupDetail } from "@/lib/db/queries/community-groups";
import type { FeedPost } from "@/lib/db/queries/community-posts";

import { FeedComposer } from "../../feed-composer";
import { PostFeed } from "../../post-feed";
import { GroupNotice } from "./notice";

/**
 * The group's discussions: hidden from outsiders of a private group, read-only
 * once closed, and with the composer only for those who may post.
 */
export function DiscussionsTab({
  detail,
  initialPosts,
  initialNextOffset,
  viewerName,
  postingBlocked,
}: {
  detail: GroupDetail;
  initialPosts: FeedPost[];
  initialNextOffset: number | null;
  viewerName: string;
  postingBlocked: boolean;
}) {
  const { viewer } = detail;
  const archived = detail.status === "archived";

  if (!viewer.canView) {
    return (
      <GroupNotice>
        {archived
          ? "This group is closed."
          : "This is a private group. Only its members can see what is shared here."}
      </GroupNotice>
    );
  }

  return (
    <>
      <DiscussionsComposer
        detail={detail}
        viewerName={viewerName}
        postingBlocked={postingBlocked}
      />
      <PostFeed
        source={{ type: "group", id: detail.id }}
        initialPosts={initialPosts}
        initialNextOffset={initialNextOffset}
        viewerName={viewerName}
        viewerUnitName={null}
        canRepost={false}
        isAdmin={viewer.canManage}
        emptyText="Nothing here yet. Start the first discussion."
      />
    </>
  );
}

function DiscussionsComposer({
  detail,
  viewerName,
  postingBlocked,
}: {
  detail: GroupDetail;
  viewerName: string;
  postingBlocked: boolean;
}) {
  const { viewer } = detail;
  if (detail.status === "archived") {
    return <GroupNotice>This group is closed, so nothing new can be posted.</GroupNotice>;
  }
  if (!viewer.canPost) {
    return <GroupNotice>Join this group to post and comment.</GroupNotice>;
  }
  return (
    <FeedComposer
      viewerName={viewerName}
      unitName={null}
      target={{ scope: "group", id: detail.id }}
      officialReach={viewer.canManage ? "all" : "none"}
      postingBlocked={postingBlocked}
    />
  );
}
