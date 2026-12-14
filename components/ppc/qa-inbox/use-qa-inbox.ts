"use client";

import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { useQueryClient } from "@tanstack/react-query";

import {
  closeQaThread,
  fetchThreadMessages,
  reopenQaThread,
  replyToThread,
  updateQaThreadAssignment,
} from "@/app/ppc/_actions/qa-actions";
import { ADMIN_QUERY_KEYS } from "@/lib/admin-query";
import {
  filterQaInbox,
  getQaInboxCounts,
  resolveNextSelectedThreadId,
} from "@/lib/ppc-staff-workflows";

import {
  createAssigneeLabel,
  parseMessages,
  patchThread,
  sortedLevelIds,
  type AssignmentScope,
  type QaInboxClientProps,
  type QaInboxMessage,
  type QaInboxThread,
  type TabKey,
} from "./qa-inbox-model";

type SetThreads = React.Dispatch<React.SetStateAction<QaInboxThread[]>>;
type SetText = React.Dispatch<React.SetStateAction<string>>;
type SetFeedback = React.Dispatch<React.SetStateAction<string | null>>;

/** Local copy of the threads, replaced when fresh ones arrive from the server. */
function useThreadRecords(threads: QaInboxThread[]) {
  const [threadRecords, setThreadRecords] = useState(threads);
  const [syncedThreads, setSyncedThreads] = useState(threads);

  // Take fresh threads from the server during render, not in an effect.
  if (threads !== syncedThreads) {
    setSyncedThreads(threads);
    setThreadRecords(threads);
  }

  return [threadRecords, setThreadRecords] as const;
}

function useInboxFilters(threadRecords: QaInboxThread[], currentStaffId: string) {
  const [activeTab, setActiveTab] = useState<TabKey>("open");
  const [assignmentScope, setAssignmentScope] = useState<AssignmentScope>("all");
  const [levelFilter, setLevelFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const counts = useMemo(() => getQaInboxCounts(threadRecords), [threadRecords]);
  const levelOptions = useMemo(() => sortedLevelIds(threadRecords), [threadRecords]);

  const filtered = useMemo(
    () =>
      filterQaInbox(threadRecords, {
        activeTab,
        assignmentScope,
        currentStaffId,
        levelId: levelFilter,
        query: searchQuery,
      }),
    [threadRecords, activeTab, assignmentScope, currentStaffId, levelFilter, searchQuery],
  );

  return {
    activeTab,
    setActiveTab,
    assignmentScope,
    setAssignmentScope,
    levelFilter,
    setLevelFilter,
    searchQuery,
    setSearchQuery,
    counts,
    levelOptions,
    filtered,
  };
}

/** The selected thread, plus the reply draft and feedback that belong to it. */
function useThreadSelection(filtered: QaInboxThread[]) {
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  // Keep the selection on a visible thread, adjusted during render.
  const nextSelectedId = resolveNextSelectedThreadId(filtered, selectedId);
  if (nextSelectedId !== selectedId) {
    setSelectedId(nextSelectedId);
    setReplyText("");
    setFeedback(null);
  }

  const selectThread = useCallback((threadId: number) => {
    setSelectedId(threadId);
    setReplyText("");
    setFeedback(null);
  }, []);

  return { selectedId, selectThread, replyText, setReplyText, feedback, setFeedback };
}

/** The assignment picker's value, reset when the thread or its assignee changes. */
function useAssignmentValue(selectedThread: QaInboxThread | undefined) {
  const [assignmentValue, setAssignmentValue] = useState("");
  const assignmentKey = selectedThread
    ? `${selectedThread.id}:${selectedThread.assignedToId ?? ""}`
    : null;
  const [syncedAssignmentKey, setSyncedAssignmentKey] = useState<
    string | null | undefined
  >(undefined);
  if (assignmentKey !== syncedAssignmentKey) {
    setSyncedAssignmentKey(assignmentKey);
    setAssignmentValue(selectedThread?.assignedToId ?? "");
  }

  return [assignmentValue, setAssignmentValue] as const;
}

function useThreadMessages(selectedId: number | null, setFeedback: SetFeedback) {
  const [messages, setMessages] = useState<QaInboxMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Clear the old thread's messages as soon as the selection changes.
  const [messagesThreadId, setMessagesThreadId] = useState<number | null>(null);
  if (selectedId !== messagesThreadId) {
    setMessagesThreadId(selectedId);
    setMessages([]);
    setLoadingMessages(selectedId != null);
  }

  useEffect(() => {
    if (selectedId == null) {
      return;
    }

    let isCancelled = false;

    fetchThreadMessages(selectedId).then((result) => {
      if (isCancelled) {
        return;
      }
      if (result.error) {
        setFeedback(result.error);
        setLoadingMessages(false);
        return;
      }
      setMessages(parseMessages(result));
      setLoadingMessages(false);
    });

    return () => {
      isCancelled = true;
    };
  }, [selectedId, setFeedback]);

  return { messages, setMessages, loadingMessages };
}

type ThreadActionsInput = {
  selectedId: number | null;
  replyText: string;
  currentStaffId: string;
  setThreadRecords: SetThreads;
  setReplyText: SetText;
  setFeedback: SetFeedback;
  setMessages: React.Dispatch<React.SetStateAction<QaInboxMessage[]>>;
};

function useThreadActions({
  selectedId,
  replyText,
  currentStaffId,
  setThreadRecords,
  setReplyText,
  setFeedback,
  setMessages,
}: ThreadActionsInput) {
  const queryClient = useQueryClient();
  const [isPending, startTransition] = useTransition();

  const refreshInbox = () => queryClient.invalidateQueries({ queryKey: ADMIN_QUERY_KEYS.qa });
  const updateThread = (threadId: number, patch: Partial<QaInboxThread>) =>
    setThreadRecords((prev) => patchThread(prev, threadId, patch));

  const handleReply = () => {
    if (!replyText.trim() || selectedId == null) return;
    startTransition(async () => {
      const replyResult = await replyToThread({
        threadId: selectedId,
        content: replyText.trim(),
      });
      if (replyResult.error) {
        setFeedback(replyResult.error);
        return;
      }
      updateThread(selectedId, { assignedToId: currentStaffId, status: "answered" });
      setReplyText("");
      setFeedback("Reply sent.");
      const result = await fetchThreadMessages(selectedId);
      if (result.error) {
        setFeedback(result.error);
        return;
      }
      setMessages(parseMessages(result));
      await refreshInbox();
    });
  };

  const handleClose = () => {
    if (selectedId == null) return;
    startTransition(async () => {
      await closeQaThread(selectedId);
      updateThread(selectedId, { status: "closed" });
      setFeedback("Thread closed.");
      setReplyText("");
      await refreshInbox();
    });
  };

  const handleReopen = () => {
    if (selectedId == null) return;
    startTransition(async () => {
      await reopenQaThread(selectedId);
      updateThread(selectedId, { status: "open" });
      setFeedback("Thread reopened.");
      await refreshInbox();
    });
  };

  const handleAssignmentUpdate = (threadId: number, nextAssignedToId: string | null) => {
    startTransition(async () => {
      const result = await updateQaThreadAssignment(threadId, nextAssignedToId);
      if (result.error) {
        setFeedback(result.error);
        return;
      }
      updateThread(threadId, { assignedToId: nextAssignedToId });
      await refreshInbox();
    });
  };

  return { isPending, handleReply, handleClose, handleReopen, handleAssignmentUpdate };
}

export type QaThreadActions = ReturnType<typeof useThreadActions>;

/** Everything the Q&A inbox holds: the threads, the filters, the selection and its actions. */
export function useQaInbox({
  threads,
  currentStaffId,
  staffOptions,
}: Pick<QaInboxClientProps, "threads" | "currentStaffId" | "staffOptions">) {
  const [threadRecords, setThreadRecords] = useThreadRecords(threads);
  const filters = useInboxFilters(threadRecords, currentStaffId);
  const selection = useThreadSelection(filters.filtered);
  const selectedThread = threadRecords.find((t) => t.id === selection.selectedId);
  const [assignmentValue, setAssignmentValue] = useAssignmentValue(selectedThread);
  const assigneeLabel = useMemo(
    () => createAssigneeLabel(staffOptions, currentStaffId),
    [currentStaffId, staffOptions],
  );
  const { messages, setMessages, loadingMessages } = useThreadMessages(
    selection.selectedId,
    selection.setFeedback,
  );
  const actions = useThreadActions({
    selectedId: selection.selectedId,
    replyText: selection.replyText,
    currentStaffId,
    setThreadRecords,
    setReplyText: selection.setReplyText,
    setFeedback: selection.setFeedback,
    setMessages,
  });

  return {
    filters,
    selection,
    selectedThread,
    assignmentValue,
    setAssignmentValue,
    assigneeLabel,
    messages,
    loadingMessages,
    actions,
  };
}
