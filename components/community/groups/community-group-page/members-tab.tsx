"use client";

import type {
  GroupDetail,
  GroupMemberView,
} from "@/lib/db/queries/community-groups";

import { ActionMenu, type MenuAction } from "../../action-menu";
import { Avatar } from "../../avatar";
import { MessageButton } from "../../messages/message-button";
import { GroupNotice } from "./notice";
import { card, ROLE_LABEL } from "./shared";

/** Who is in the group, for those who can see inside it. */
export function MembersTab({
  detail,
  memberActions,
}: {
  detail: GroupDetail;
  memberActions: (member: GroupMemberView) => MenuAction[];
}) {
  if (!detail.viewer.canView) {
    return <GroupNotice>Only members can see who is in a private group.</GroupNotice>;
  }
  return (
    <section className={`${card} overflow-hidden`}>
      <ul className="divide-y divide-[var(--color-community-edge)]">
        {detail.members.map((member) => (
          <MemberRow
            key={member.memberId}
            member={member}
            actions={memberActions(member)}
          />
        ))}
      </ul>
    </section>
  );
}

function MemberRow({
  member,
  actions,
}: {
  member: GroupMemberView;
  actions: MenuAction[];
}) {
  const role = ROLE_LABEL[member.role];
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
      <span className="flex min-w-0 items-center gap-2.5">
        <Avatar name={member.firstName} size={32} />
        <span className="grid min-w-0">
          <span className="flex items-center gap-1.5 font-medium text-[var(--color-community-ink)]">
            <span className="truncate">
              {member.firstName}
              {member.isYou ? " (you)" : ""}
            </span>
            {role ? (
              <span className="rounded-full bg-[var(--color-community-sky-soft)] px-2 py-0.5 text-[0.7rem] font-medium text-[var(--color-community-blue)]">
                {role}
              </span>
            ) : null}
          </span>
          <span className="text-xs text-[var(--color-community-muted)]">
            Joined {member.joinedMonth}
          </span>
        </span>
      </span>
      <span className="flex items-center gap-1">
        {member.messageUserId ? (
          <MessageButton userId={member.messageUserId} />
        ) : null}
        <ActionMenu label={`Manage ${member.firstName}`} actions={actions} />
      </span>
    </li>
  );
}
