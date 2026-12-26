import type { ReactNode } from "react";

import { MessagesShell } from "@/components/community/messages/messages-shell";
import {
  canAccessCommunity,
  getCommunityContext,
} from "@/lib/community/context";
import { listConversations } from "@/lib/db/queries/community-messages";
import { listOwnWaitingQuestions } from "@/lib/db/queries/sogp-episode-questions";

export default async function CommunityMessagesLayout({
  children,
}: {
  children: ReactNode;
}) {
  const ctx = await getCommunityContext();

  // Each page guards itself; without community access, skip the inbox shell
  // and let the page's own redirect run.
  if (!ctx || !canAccessCommunity(ctx)) {
    return <>{children}</>;
  }

  // The inbox comes with the page; if it can't be read here, the list loads it in the browser as before.
  const [conversations, questions] = await Promise.all([
    listConversations(ctx.userId).catch(() => null),
    listOwnWaitingQuestions(ctx.userId).catch(() => []),
  ]);
  const initialInbox = conversations
    ? { conversations, questions, unreadTotal: conversations.reduce((sum, c) => sum + c.unreadCount, 0) }
    : undefined;
  return <MessagesShell initialInbox={initialInbox}>{children}</MessagesShell>;
}
