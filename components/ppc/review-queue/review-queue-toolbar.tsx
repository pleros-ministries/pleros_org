"use client";

import { Search } from "lucide-react";

import { cn } from "@/lib/utils";

import { tabs, type AssignmentScope, type TabKey } from "./review-queue-model";

type ReviewQueueTabsProps = {
  activeTab: TabKey;
  counts: Partial<Record<TabKey, number>>;
  onSelect: (tab: TabKey) => void;
};

export function ReviewQueueTabs({ activeTab, counts, onSelect }: ReviewQueueTabsProps) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-zinc-200">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        return (
          <button
            key={tab.key}
            onClick={() => onSelect(tab.key)}
            className={cn(
              "flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-xs font-medium transition-colors",
              isActive
                ? "border-[var(--color-brand-blue)] text-zinc-900"
                : "border-transparent text-zinc-400 hover:text-zinc-600",
            )}
          >
            {tab.label}
            <span
              className={cn(
                "rounded-full px-1.5 py-0.5 text-[10px]",
                isActive
                  ? "bg-[var(--color-brand-blue)] text-white"
                  : "bg-zinc-100 text-zinc-500",
              )}
            >
              {counts[tab.key] ?? 0}
            </span>
          </button>
        );
      })}
    </div>
  );
}

type ReviewQueueFiltersProps = {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  levelFilter: string;
  levelOptions: number[];
  onLevelChange: (levelId: string) => void;
  assignmentScope: AssignmentScope;
  onAssignmentScopeChange: (scope: AssignmentScope) => void;
};

export function ReviewQueueFilters({
  searchQuery,
  onSearchChange,
  levelFilter,
  levelOptions,
  onLevelChange,
  assignmentScope,
  onAssignmentScopeChange,
}: ReviewQueueFiltersProps) {
  return (
    <div className="grid gap-2 rounded-sm border border-zinc-200 bg-white p-3 lg:grid-cols-[minmax(0,1fr)_120px_140px]">
      <label className="relative block">
        <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-zinc-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(event) => onSearchChange(event.target.value)}
          placeholder="Search by student, lesson, or response"
          className="h-8 w-full rounded-sm border border-zinc-200 bg-zinc-50 pl-8 pr-2 text-xs outline-none placeholder:text-zinc-300 focus:border-zinc-400"
        />
      </label>
      <select
        aria-label="Filter by level"
        value={levelFilter}
        onChange={(event) => onLevelChange(event.target.value)}
        className="h-8 rounded-sm border border-zinc-200 bg-zinc-50 px-2 text-xs outline-none focus:border-zinc-400"
      >
        <option value="all">All levels</option>
        {levelOptions.map((levelId) => (
          <option key={levelId} value={String(levelId)}>
            Level {levelId}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by assignment"
        value={assignmentScope}
        onChange={(event) =>
          onAssignmentScopeChange(event.target.value as AssignmentScope)
        }
        className="h-8 rounded-sm border border-zinc-200 bg-zinc-50 px-2 text-xs outline-none focus:border-zinc-400"
      >
        <option value="all">All assignments</option>
        <option value="mine">Mine</option>
        <option value="unassigned">Unassigned</option>
      </select>
    </div>
  );
}
