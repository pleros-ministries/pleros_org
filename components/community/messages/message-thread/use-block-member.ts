"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { BanIcon } from "lucide-react";

import type { ConversationDetail } from "@/lib/db/queries/community-messages";
import {
  blockMember,
  unblockMember,
} from "@/app/(site)/dashboard/community/_actions/message-actions";

import type { MenuAction } from "../../action-menu";

/** Blocking and unblocking the other person, and the conversation menu that offers it. */
export function useBlockMember({
  conversation,
  setError,
}: {
  conversation: ConversationDetail;
  setError: (error: string | null) => void;
}) {
  const router = useRouter();
  const [blockPending, startBlockTransition] = useTransition();
  const { other } = conversation;

  function setBlocked(blocked: boolean) {
    setError(null);
    startBlockTransition(async () => {
      try {
        const result = blocked
          ? await blockMember(other.userId)
          : await unblockMember(other.userId);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        router.refresh();
      } catch {
        setError("Could not update that. Try again.");
      }
    });
  }

  const menuActions: MenuAction[] = [
    conversation.blockedByMe
      ? {
          key: "unblock",
          label: `Unblock ${other.name}`,
          icon: BanIcon,
          onSelect: () => setBlocked(false),
        }
      : {
          key: "block",
          label: `Block ${other.name}`,
          icon: BanIcon,
          danger: true,
          onSelect: () => {
            if (
              window.confirm(
                `Block ${other.name}? Neither of you will be able to message the other.`,
              )
            ) {
              setBlocked(true);
            }
          },
        },
  ];

  return { blockPending, setBlocked, menuActions };
}
