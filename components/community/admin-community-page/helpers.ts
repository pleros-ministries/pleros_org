import type { OpenFlag } from "@/lib/db/queries/community-posts";
import type { RestrictedMember } from "@/lib/db/queries/community-restrictions";

/** Runs a server action and shows its note (or error) in the status line. */
export type RunAction = (action: () => Promise<unknown>, note?: string) => void;

export const MAX_POST_IMAGES = 4;

/** The status line after a backfill, or null when the result isn't one. */
export function backfillSummary(result: unknown): string | null {
  if (!result || typeof result !== "object" || !("assigned" in result)) {
    return null;
  }
  const r = result as { total: number; assigned: number; failed: number };
  return `Backfill: ${r.assigned}/${r.total} placed, ${r.failed} failed.`;
}

export function flagKindLabel(targetType: OpenFlag["targetType"]): string {
  if (targetType === "message") return "Private message";
  if (targetType === "post") return "Post";
  return "Comment";
}

/** Copy for a flag's actions; a reported message is removed, not hidden. */
export function flagCopy(flag: OpenFlag) {
  const messaging = flag.targetType === "message";
  return {
    messaging,
    hideLabel: messaging ? "Remove message" : "Hide content",
    hideNote: messaging
      ? "Message removed, flag closed."
      : "Content hidden, flag closed.",
    pauseLabel: messaging
      ? "Pause author's messaging"
      : "Pause author's posting",
    pauseNote: messaging
      ? "Private messaging paused for this member."
      : "Posting paused for this member.",
    scopeNote: messaging
      ? " · only this message is shown, not the conversation"
      : "",
  };
}

export function pausedSummary(member: RestrictedMember): string {
  return [
    member.postingBlocked ? "Posting paused" : null,
    member.messagingBlocked ? "Messaging paused" : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function countSuffix(count: number): string {
  return count > 0 ? ` (${count})` : "";
}
