"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import type { DirectMessage } from "@/lib/db/queries/community-messages";
import { DM_PAGE_SIZE } from "@/lib/community/messaging";
import { communityKeys } from "@/lib/community/query-keys";
import {
  markConversationSeen,
  sendDirectMessage,
} from "@/app/(site)/dashboard/community/_actions/message-actions";

import { fetchMessages, latestId, mergeMessages } from "./messages";

type SendVars = { body: string; draftId: number };

/** Sends a message optimistically: it shows at once and is taken back with a message on failure. */
function useSendMessage({
  conversationId,
  onFailed,
}: {
  conversationId: number;
  onFailed: (body: string, message: string) => void;
}) {
  const queryClient = useQueryClient();
  const messagesKey = communityKeys.messages(conversationId);
  return useMutation({
    mutationFn: async (vars: SendVars) => {
      const result = await sendDirectMessage({ conversationId, body: vars.body });
      if (!result.ok) throw new Error(result.error);
      return result.message;
    },
    onMutate: async (vars) => {
      await queryClient.cancelQueries({ queryKey: messagesKey });
      queryClient.setQueryData<DirectMessage[]>(messagesKey, (old) => [
        ...(old ?? []),
        {
          id: vars.draftId,
          body: vars.body,
          mine: true,
          createdAt: new Date().toISOString(),
        },
      ]);
    },
    onSuccess: (message, vars) => {
      queryClient.setQueryData<DirectMessage[]>(messagesKey, (old) =>
        mergeMessages(
          (old ?? []).filter((m) => m.id !== vars.draftId),
          [message],
        ),
      );
      queryClient.invalidateQueries({ queryKey: communityKeys.conversations() });
    },
    onError: (e, vars) => {
      queryClient.setQueryData<DirectMessage[]>(messagesKey, (old) =>
        (old ?? []).filter((m) => m.id !== vars.draftId),
      );
      onFailed(
        vars.body,
        e instanceof Error ? e.message : "Could not send your message. Try again.",
      );
    },
  });
}

/** Polling fetches only messages newer than the newest one already shown. */
function usePolledMessages({
  conversationId,
  initialMessages,
  paused,
}: {
  conversationId: number;
  initialMessages: DirectMessage[];
  paused: boolean;
}) {
  const queryClient = useQueryClient();
  const messagesKey = communityKeys.messages(conversationId);
  const { data } = useQuery({
    queryKey: messagesKey,
    queryFn: async () => {
      const current =
        queryClient.getQueryData<DirectMessage[]>(messagesKey) ?? initialMessages;
      const fresh = await fetchMessages(conversationId, {
        after: latestId(current),
      });
      return mergeMessages(
        queryClient.getQueryData<DirectMessage[]>(messagesKey) ?? current,
        fresh,
      );
    },
    initialData: initialMessages,
    staleTime: 0,
    refetchInterval: paused ? false : 5_000,
    refetchIntervalInBackground: false,
  });
  return data;
}

/** Opening the thread, or receiving a message while it is open, marks it read. */
function useMarkSeen(conversationId: number, newestIncomingId: number) {
  const queryClient = useQueryClient();
  useEffect(() => {
    if (newestIncomingId === 0) return;
    let cancelled = false;
    markConversationSeen({ conversationId, upToId: newestIncomingId })
      .then(() => {
        if (cancelled) return;
        queryClient.invalidateQueries({
          queryKey: communityKeys.conversations(),
        });
        queryClient.invalidateQueries({
          queryKey: communityKeys.unreadMessages(),
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [conversationId, newestIncomingId, queryClient]);
}

/** Pages older messages in, a page at a time, before the oldest one shown. */
function useEarlierMessages({
  conversationId,
  messages,
  initialHasEarlier,
  onError,
}: {
  conversationId: number;
  messages: DirectMessage[];
  initialHasEarlier: boolean;
  onError: (message: string) => void;
}) {
  const queryClient = useQueryClient();
  const [hasEarlier, setHasEarlier] = useState(initialHasEarlier);
  const [loadingEarlier, setLoadingEarlier] = useState(false);

  async function loadEarlier() {
    const first = messages.find((m) => m.id > 0);
    if (!first || loadingEarlier) return;
    setLoadingEarlier(true);
    try {
      const older = await fetchMessages(conversationId, { before: first.id });
      if (older.length < DM_PAGE_SIZE) setHasEarlier(false);
      queryClient.setQueryData<DirectMessage[]>(
        communityKeys.messages(conversationId),
        (old) => mergeMessages(older, old ?? []),
      );
    } catch {
      onError("Could not load earlier messages. Try again.");
    } finally {
      setLoadingEarlier(false);
    }
  }

  return { hasEarlier, loadingEarlier, loadEarlier };
}

/**
 * The thread's messages and composer state: history, live updates by polling,
 * optimistic sending, earlier pages and read marking.
 */
export function useThreadMessages({
  conversationId,
  initialMessages,
  initialHasEarlier,
}: {
  conversationId: number;
  initialMessages: DirectMessage[];
  initialHasEarlier: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const sendMutation = useSendMessage({
    conversationId,
    onFailed: (body, message) => {
      setDraft((current) => current || body);
      setError(message);
    },
  });

  const messages = usePolledMessages({
    conversationId,
    initialMessages,
    paused: sendMutation.isPending,
  });

  const newestId = latestId(messages);
  const newestIncomingId = latestId(messages.filter((m) => !m.mine));

  // Keep the newest message in view.
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [newestId, messages.length]);

  useMarkSeen(conversationId, newestIncomingId);

  const earlier = useEarlierMessages({
    conversationId,
    messages,
    initialHasEarlier,
    onError: setError,
  });

  function send() {
    const body = draft.trim();
    if (!body || sendMutation.isPending) return;
    setError(null);
    setDraft("");
    sendMutation.mutate({ body, draftId: -Date.now() });
  }

  return {
    messages,
    scrollRef,
    draft,
    setDraft,
    error,
    setError,
    send,
    sending: sendMutation.isPending,
    ...earlier,
  };
}
