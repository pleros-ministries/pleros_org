import type { ConversationDetail } from "@/lib/db/queries/community-messages";

import { ActionMenu, type MenuAction } from "../../action-menu";
import { Avatar } from "../../avatar";

/** The other person's name and group, with the conversation options. */
export function ThreadHeader({
  other,
  menuActions,
}: {
  other: ConversationDetail["other"];
  menuActions: MenuAction[];
}) {
  return (
    <header className="flex items-center gap-3 border-b border-[var(--color-community-edge)] px-3 py-2.5 sm:px-4">
      <Avatar name={other.name} size={36} />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-[var(--color-community-ink)]">
          {other.name}
        </p>
        {other.unitName ? (
          <p className="truncate text-xs text-[var(--color-community-muted)]">
            {other.unitName}
          </p>
        ) : null}
      </div>
      <ActionMenu label="Conversation options" actions={menuActions} />
    </header>
  );
}
