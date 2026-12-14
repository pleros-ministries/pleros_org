"use client";

import { LevelBadge } from "@/components/ppc/level-badge";
import { StatusBadge } from "@/components/ppc/status-badge";
import { cn } from "@/lib/utils";

import {
  formatOpenedDate,
  statusBadgeVariant,
  threadTableColumns,
  type AssigneeLabel,
  type QaInboxThread,
} from "./qa-inbox-model";

type ThreadListProps = {
  threads: QaInboxThread[];
  selectedId: number | null;
  onSelect: (threadId: number) => void;
  assigneeLabel: AssigneeLabel;
};

type ThreadItemProps = {
  thread: QaInboxThread;
  isSelected: boolean;
  onSelect: (threadId: number) => void;
  assigneeLabel: AssigneeLabel;
};

function ThreadStatusBadge({ status }: { status: string }) {
  return <StatusBadge status={status} variant={statusBadgeVariant(status)} />;
}

function ThreadCard({ thread, isSelected, onSelect, assigneeLabel }: ThreadItemProps) {
  return (
    <button
      onClick={() => onSelect(thread.id)}
      className={cn(
        "rounded-sm border px-3 py-2 text-left transition-colors",
        isSelected
          ? "border-zinc-400 bg-zinc-50"
          : "border-zinc-200 bg-white hover:bg-zinc-50",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-zinc-900">
            {thread.subject}
          </p>
          <div className="mt-1 flex items-center gap-1.5 text-[10px] text-zinc-400">
            <span className="truncate">{thread.studentName}</span>
            <LevelBadge level={thread.levelId} size="sm" />
            <span className="truncate">L{thread.lessonNumber}</span>
          </div>
          <p className="mt-1 text-[10px] text-zinc-400">
            {assigneeLabel(thread.assignedToId)}
          </p>
        </div>
        <ThreadStatusBadge status={thread.status} />
      </div>
    </button>
  );
}

function ThreadRow({ thread, isSelected, onSelect, assigneeLabel }: ThreadItemProps) {
  return (
    <tr
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => onSelect(thread.id)}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(thread.id);
        }
      }}
      className={cn(
        "cursor-pointer border-b border-zinc-50 last:border-0 hover:bg-zinc-50",
        isSelected && "bg-zinc-50",
      )}
    >
      <td className="px-3 py-2 text-xs font-medium text-zinc-900">
        {thread.subject}
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center gap-2">
          <span className="text-xs text-zinc-700">
            {thread.studentName}
          </span>
          <LevelBadge level={thread.levelId} size="sm" />
          <span className="text-[11px] text-zinc-400">
            L{thread.lessonNumber}
          </span>
        </div>
      </td>
      <td className="px-3 py-2">
        <ThreadStatusBadge status={thread.status} />
      </td>
      <td className="px-3 py-2 text-xs text-zinc-500">
        {assigneeLabel(thread.assignedToId)}
      </td>
      <td className="px-3 py-2 text-xs text-zinc-500">
        {formatOpenedDate(thread.createdAt)}
      </td>
    </tr>
  );
}

function ThreadTable({ threads, selectedId, onSelect, assigneeLabel }: ThreadListProps) {
  return (
    <div className="hidden max-h-[600px] overflow-x-auto overflow-y-auto rounded-sm border border-zinc-200 bg-white md:block">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-zinc-100">
            {threadTableColumns.map((column) => (
              <th
                key={column}
                className="px-3 py-2 text-[11px] font-medium uppercase tracking-wider text-zinc-400"
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {threads.map((thread) => (
            <ThreadRow
              key={thread.id}
              thread={thread}
              isSelected={selectedId === thread.id}
              onSelect={onSelect}
              assigneeLabel={assigneeLabel}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The phone cards and the wider table; CSS shows one or the other. */
export function QaInboxThreadList(props: ThreadListProps) {
  const { threads, selectedId, onSelect, assigneeLabel } = props;

  if (threads.length === 0) {
    return (
      <div className="rounded-sm border border-zinc-200 bg-white px-4 py-8 text-center text-xs text-zinc-400">
        No threads match this inbox view
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-2 md:hidden">
        {threads.map((thread) => (
          <ThreadCard
            key={thread.id}
            thread={thread}
            isSelected={selectedId === thread.id}
            onSelect={onSelect}
            assigneeLabel={assigneeLabel}
          />
        ))}
      </div>

      <ThreadTable {...props} />
    </>
  );
}
