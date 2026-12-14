"use client";

import type { GroupDetail } from "@/lib/db/queries/community-groups";
import { leaveCommunityGroup } from "@/app/(site)/dashboard/community/_actions/group-actions";

import { ActionMenu, type MenuAction } from "../../action-menu";
import { AddContactAction, GroupHero } from "../group-hero";
import { heroMeta, heroTag, type RunGroupAction } from "./shared";

/** The group's illustrated hero with Add contact, Leave and its options. */
export function GroupPageHero({
  detail,
  groupActions,
  pending,
  run,
}: {
  detail: GroupDetail;
  groupActions: MenuAction[];
  pending: boolean;
  run: RunGroupAction;
}) {
  const { viewer } = detail;
  return (
    <GroupHero
      art={detail.privacy === "private" ? "private" : "public"}
      tag={heroTag(detail)}
      title={detail.name}
      meta={heroMeta(detail)}
      actions={<>
        {viewer.isMember ? <AddContactAction /> : null}
        {viewer.isMember && !viewer.isOwner ? (
          <LeaveButton groupId={detail.id} pending={pending} run={run} />
        ) : null}
        <span className="ml-auto"><ActionMenu label="Group options" actions={groupActions} /></span>
      </>}
    />
  );
}

function LeaveButton({
  groupId,
  pending,
  run,
}: {
  groupId: number;
  pending: boolean;
  run: RunGroupAction;
}) {
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (window.confirm("Leave this group?")) {
          run(() => leaveCommunityGroup(groupId));
        }
      }}
      className="inline-flex h-8 items-center rounded-[10px] border border-[var(--dashboard-panel-edge,#e2e5ea)] bg-white px-3 text-[12.5px] font-medium text-[var(--color-community-ink)] disabled:opacity-60"
    >
      Leave
    </button>
  );
}
