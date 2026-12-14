"use client";

import { Loader2, MessageSquare, RotateCcw, Send, XCircle } from "lucide-react";

import { ThreadView } from "@/components/ppc/thread-view";

import type {
  AssigneeLabel,
  QaInboxMessage,
  QaInboxThread,
  QaStaffOption,
  QaStaffRole,
} from "./qa-inbox-model";
import type { QaThreadActions } from "./use-qa-inbox";

const assignmentButtonClass =
  "h-8 rounded-sm border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 hover:bg-zinc-100 disabled:opacity-50";

export function QaInboxNoSelection() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <MessageSquare className="size-8 text-zinc-200" />
      <p className="mt-2 text-xs text-zinc-400">
        Select a thread to view
      </p>
    </div>
  );
}

function ThreadHeader({ thread }: { thread: QaInboxThread }) {
  return (
    <div>
      <p className="text-sm font-medium text-zinc-900">
        {thread.subject}
      </p>
      <div className="mt-0.5 flex flex-wrap gap-2 text-[10px] text-zinc-400">
        <span>{thread.studentName}</span>
        <span>{thread.studentEmail}</span>
        <span>
          {thread.lessonTitle} (L{thread.lessonNumber})
        </span>
      </div>
    </div>
  );
}

type AssignmentControlsProps = {
  thread: QaInboxThread;
  currentStaffId: string;
  staffOptions: QaStaffOption[];
  assignmentValue: string;
  onAssignmentValueChange: (value: string) => void;
  isPending: boolean;
  onAssign: (threadId: number, assignedToId: string | null) => void;
};

function AdminAssignmentControls({
  thread,
  staffOptions,
  assignmentValue,
  onAssignmentValueChange,
  isPending,
  onAssign,
}: Omit<AssignmentControlsProps, "currentStaffId">) {
  const isUnchanged = assignmentValue === (thread.assignedToId ?? "");
  return (
    <div className="flex flex-wrap items-center gap-2">
      <select
        aria-label="Assign to"
        value={assignmentValue}
        onChange={(event) => onAssignmentValueChange(event.target.value)}
        className="h-8 rounded-sm border border-zinc-200 bg-white px-2 text-xs outline-none focus:border-zinc-400"
      >
        <option value="">Unassigned</option>
        {staffOptions.map((staff) => (
          <option key={staff.id} value={staff.id}>
            {staff.name}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => onAssign(thread.id, assignmentValue || null)}
        disabled={isPending || isUnchanged}
        className={assignmentButtonClass}
      >
        Save assignment
      </button>
    </div>
  );
}

function InstructorAssignmentControls({
  thread,
  currentStaffId,
  isPending,
  onAssign,
}: Pick<AssignmentControlsProps, "thread" | "currentStaffId" | "isPending" | "onAssign">) {
  const isMine = thread.assignedToId === currentStaffId;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => onAssign(thread.id, isMine ? null : currentStaffId)}
        disabled={isPending}
        className={assignmentButtonClass}
      >
        {isMine ? "Unassign" : "Assign to me"}
      </button>
    </div>
  );
}

function AssignmentPanel({
  currentStaffRole,
  assigneeLabel,
  ...controls
}: AssignmentControlsProps & { currentStaffRole: QaStaffRole; assigneeLabel: AssigneeLabel }) {
  return (
    <div className="rounded-sm border border-zinc-100 bg-zinc-50 px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium text-zinc-700">
            Assignment
          </p>
          <p className="text-[11px] text-zinc-500">
            {assigneeLabel(controls.thread.assignedToId)}
          </p>
        </div>

        {currentStaffRole === "admin" ? (
          <AdminAssignmentControls {...controls} />
        ) : (
          <InstructorAssignmentControls {...controls} />
        )}
      </div>
    </div>
  );
}

function ThreadMessages({ loading, messages }: { loading: boolean; messages: QaInboxMessage[] }) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-6">
        <Loader2 className="size-4 animate-spin text-zinc-400" />
      </div>
    );
  }

  return <ThreadView messages={messages} />;
}

type ReplyBoxProps = {
  replyText: string;
  onReplyTextChange: (text: string) => void;
  isPending: boolean;
  onReply: () => void;
  onClose: () => void;
};

function ReplyBox({ replyText, onReplyTextChange, isPending, onReply, onClose }: ReplyBoxProps) {
  return (
    <div className="grid max-w-md gap-2">
      <textarea
        aria-label="Reply"
        placeholder="Write a reply…"
        value={replyText}
        onChange={(e) => onReplyTextChange(e.target.value)}
        rows={3}
        className="w-full rounded-sm border border-zinc-200 px-3 py-2 text-xs text-zinc-700 outline-none placeholder:text-zinc-400 focus:border-zinc-400"
      />
      <div className="flex gap-2">
        <button
          onClick={onReply}
          disabled={isPending || !replyText.trim()}
          className="flex h-7 items-center gap-1.5 rounded-sm bg-[var(--color-brand-blue)] px-3 text-xs font-medium text-white hover:bg-[var(--color-brand-blue-hover)] disabled:opacity-50"
        >
          <Send className="size-3" />
          Send reply
        </button>
        <button
          onClick={onClose}
          disabled={isPending}
          className="flex h-7 items-center gap-1.5 rounded-sm border border-zinc-200 px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
        >
          <XCircle className="size-3" />
          Close thread
        </button>
      </div>
    </div>
  );
}

function ClosedThreadNotice({ isPending, onReopen }: { isPending: boolean; onReopen: () => void }) {
  return (
    <div className="grid max-w-md gap-2">
      <p className="text-[11px] text-zinc-500">
        This thread is closed. Reopen it to continue the conversation.
      </p>
      <div>
        <button
          onClick={onReopen}
          disabled={isPending}
          className="flex h-7 items-center gap-1.5 rounded-sm border border-zinc-200 px-3 text-xs font-medium text-zinc-600 hover:bg-zinc-50 disabled:opacity-50"
        >
          <RotateCcw className="size-3" />
          Reopen thread
        </button>
      </div>
    </div>
  );
}

type QaInboxThreadDetailProps = {
  thread: QaInboxThread;
  currentStaffId: string;
  currentStaffRole: QaStaffRole;
  staffOptions: QaStaffOption[];
  assigneeLabel: AssigneeLabel;
  assignmentValue: string;
  onAssignmentValueChange: (value: string) => void;
  feedback: string | null;
  loadingMessages: boolean;
  messages: QaInboxMessage[];
  replyText: string;
  onReplyTextChange: (text: string) => void;
  actions: QaThreadActions;
};

export function QaInboxThreadDetail({
  thread,
  feedback,
  loadingMessages,
  messages,
  replyText,
  onReplyTextChange,
  actions,
  ...assignment
}: QaInboxThreadDetailProps) {
  const { isPending } = actions;
  return (
    <div className="grid gap-3">
      <ThreadHeader thread={thread} />

      <AssignmentPanel
        {...assignment}
        thread={thread}
        isPending={isPending}
        onAssign={actions.handleAssignmentUpdate}
      />

      {feedback ? (
        <div className="rounded-sm border border-zinc-200 bg-zinc-50 px-2.5 py-2 text-[11px] text-zinc-600">
          {feedback}
        </div>
      ) : null}

      <ThreadMessages loading={loadingMessages} messages={messages} />

      {thread.status !== "closed" ? (
        <ReplyBox
          replyText={replyText}
          onReplyTextChange={onReplyTextChange}
          isPending={isPending}
          onReply={actions.handleReply}
          onClose={actions.handleClose}
        />
      ) : (
        <ClosedThreadNotice isPending={isPending} onReopen={actions.handleReopen} />
      )}
    </div>
  );
}
