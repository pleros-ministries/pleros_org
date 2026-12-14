import {
  EyeOffIcon,
  FlagIcon,
  MessageCircleIcon,
  PencilIcon,
  PinIcon,
  Trash2Icon,
} from "lucide-react";

import type { FeedPost } from "@/lib/db/queries/community-posts";

import type { MenuAction } from "../action-menu";

type PostMenuHandlers = {
  message: (userId: string) => void;
  edit: () => void;
  remove: () => void;
  togglePin: () => void;
  hide: () => void;
  report: () => void;
};

/** The post's "…" options, in order: Message, then Edit and Delete (yours), Pin and Hide (managers), Report (others'). */
export function postMenuActions(post: FeedPost, on: PostMenuHandlers): MenuAction[] {
  const actions: MenuAction[] = [];
  if (post.messageUserId) {
    const authorId = post.messageUserId;
    actions.push({
      key: "message",
      label: `Message ${post.authorName}`,
      icon: MessageCircleIcon,
      onSelect: () => on.message(authorId),
    });
  }
  if (post.isMine) {
    actions.push(
      { key: "edit", label: "Edit post", icon: PencilIcon, onSelect: on.edit },
      { key: "delete", label: "Delete post", icon: Trash2Icon, danger: true, onSelect: on.remove },
    );
  }
  if (post.canManage) {
    actions.push(
      { key: "pin", label: post.pinned ? "Unpin" : "Pin to top", icon: PinIcon, onSelect: on.togglePin },
      { key: "hide", label: "Hide post", icon: EyeOffIcon, onSelect: on.hide },
    );
  }
  if (!post.isMine) {
    actions.push({ key: "report", label: "Report post", icon: FlagIcon, onSelect: on.report });
  }
  return actions;
}
