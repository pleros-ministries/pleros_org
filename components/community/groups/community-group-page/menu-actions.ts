import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  SettingsIcon,
  ShieldIcon,
  UserMinusIcon,
  UserXIcon,
} from "lucide-react";

import type { GroupMemberView } from "@/lib/db/queries/community-groups";
import {
  removeGroupMember,
  setCommunityGroupArchived,
  setGroupMemberModerator,
} from "@/app/(site)/dashboard/community/_actions/group-actions";

import type { MenuAction } from "../../action-menu";
import type { RunGroupAction } from "./shared";

/** Close (asking first) or reopen a group. */
function archiveAction(groupId: number, archived: boolean, run: RunGroupAction): MenuAction {
  if (archived) {
    return {
      key: "reopen",
      label: "Reopen group",
      icon: ArchiveRestoreIcon,
      onSelect: () =>
        run(() =>
          setCommunityGroupArchived({
            groupId,
            archived: false,
          }),
        ),
    };
  }
  return {
    key: "close",
    label: "Close group",
    icon: ArchiveIcon,
    danger: true,
    onSelect: () => {
      if (
        window.confirm(
          "Close this group? Members will no longer see it. You can reopen it later.",
        )
      ) {
        run(() =>
          setCommunityGroupArchived({
            groupId,
            archived: true,
          }),
        );
      }
    },
  };
}

/** The hero's "Group options": edit, and close or reopen, for the owner and admins. */
export function groupMenuActions({
  groupId,
  archived,
  canEdit,
  onEdit,
  run,
}: {
  groupId: number;
  archived: boolean;
  canEdit: boolean;
  onEdit: () => void;
  run: RunGroupAction;
}): MenuAction[] {
  if (!canEdit) return [];
  return [
    { key: "edit", label: "Edit group", icon: SettingsIcon, onSelect: onEdit },
    archiveAction(groupId, archived, run),
  ];
}

/**
 * A member's "Manage" menu: only for people the server says the viewer may
 * manage. Moderator changes are for the owner and admins; removing (and
 * blocking, after asking) is for every manager.
 */
export function memberMenuActions(
  member: GroupMemberView,
  canEdit: boolean,
  run: RunGroupAction,
): MenuAction[] {
  if (!member.manageable) return [];
  const actions: MenuAction[] = [];
  if (canEdit) {
    const isModerator = member.role === "moderator";
    actions.push({
      key: "moderator",
      label: isModerator ? "Remove as moderator" : "Make moderator",
      icon: ShieldIcon,
      onSelect: () =>
        run(() =>
          setGroupMemberModerator({
            memberId: member.memberId,
            moderator: !isModerator,
          }),
        ),
    });
  }
  actions.push(
    {
      key: "remove",
      label: "Remove from group",
      icon: UserMinusIcon,
      onSelect: () =>
        run(() => removeGroupMember({ memberId: member.memberId, block: false })),
    },
    {
      key: "block",
      label: "Remove and block",
      icon: UserXIcon,
      danger: true,
      onSelect: () => {
        if (
          window.confirm(
            `Remove ${member.firstName} and stop them rejoining this group?`,
          )
        ) {
          run(() =>
            removeGroupMember({ memberId: member.memberId, block: true }),
          );
        }
      },
    },
  );
  return actions;
}
