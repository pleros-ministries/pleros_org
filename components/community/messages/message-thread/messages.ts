import type { DirectMessage } from "@/lib/db/queries/community-messages";

/** Fetches the messages after or before a given id in one conversation. */
export async function fetchMessages(
  conversationId: number,
  cursor: { after: number } | { before: number },
): Promise<DirectMessage[]> {
  const param =
    "after" in cursor ? `after=${cursor.after}` : `before=${cursor.before}`;
  const res = await fetch(`/api/community/messages/${conversationId}?${param}`, {
    credentials: "same-origin",
  });
  if (!res.ok) throw new Error("Failed to load messages");
  const data = (await res.json()) as { messages: DirectMessage[] };
  return data.messages;
}

/** Combines two message lists by id, oldest first. Unsent drafts (negative ids) stay last. */
export function mergeMessages(
  current: DirectMessage[],
  incoming: DirectMessage[],
): DirectMessage[] {
  const byId = new Map<number, DirectMessage>();
  for (const message of [...current, ...incoming]) byId.set(message.id, message);
  const all = [...byId.values()];
  const sent = all.filter((m) => m.id > 0).sort((a, b) => a.id - b.id);
  const drafts = all.filter((m) => m.id <= 0).sort((a, b) => b.id - a.id);
  return [...sent, ...drafts];
}

export function latestId(messages: DirectMessage[]): number {
  return messages.reduce((max, m) => (m.id > max ? m.id : max), 0);
}

/** A message not yet confirmed by the server carries a temporary id of zero or less. */
export function isSending(message: DirectMessage): boolean {
  return message.id <= 0;
}

/** Whether a message starts a new day in the thread, so it gets a day separator. */
export function startsNewDay(
  message: DirectMessage,
  previous: DirectMessage | undefined,
  dayKeyOf: (iso: string) => string,
): boolean {
  return !previous || dayKeyOf(previous.createdAt) !== dayKeyOf(message.createdAt);
}
