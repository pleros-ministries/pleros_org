"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { PrayerWatchSessionId } from "@/lib/prayer-watch";
import { cn } from "@/lib/utils";

import { BibleReadingForm } from "./bible-reading-form";
import { formatDialogDate, type AttendanceRecord, type PrayerWatchTab } from "./helpers";
import { PrayerTabForm } from "./prayer-tab-form";
import type { BibleReadingDraft } from "./use-bible-reading-draft";

const TABS: Array<[PrayerWatchTab, string]> = [
  ["prayer", "Prayer"],
  ["bible", "Bible reading"],
];

function DayTabs({
  activeTab,
  onChange,
}: {
  activeTab: PrayerWatchTab;
  onChange: (tab: PrayerWatchTab) => void;
}) {
  return (
    <div className="grid grid-cols-2 overflow-hidden rounded-[var(--radius-sm)] border border-[rgba(6,16,86,0.12)] bg-[rgba(6,16,86,0.04)] p-1">
      {TABS.map(([value, label]) => (
        <button
          key={value}
          type="button"
          onClick={() => onChange(value)}
          className={cn(
            "rounded-[calc(var(--radius-sm)-2px)] px-3 py-1.5 text-[13px] font-medium transition-colors",
            activeTab === value
              ? "bg-white text-[var(--color-brand-blue)] shadow-[var(--shadow-sm)]"
              : "text-[var(--color-text-muted)]",
          )}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function PrayerWatchDayDialog({
  dateKey,
  onClose,
  activeTab,
  onTabChange,
  attendanceRecords,
  selectedSession,
  onSelectSession,
  toggleAction,
  toggleError,
  readingDraft,
  readingAction,
  readingError,
}: {
  dateKey: string | null;
  onClose: () => void;
  activeTab: PrayerWatchTab;
  onTabChange: (tab: PrayerWatchTab) => void;
  attendanceRecords: AttendanceRecord[];
  selectedSession: PrayerWatchSessionId;
  onSelectSession: (session: PrayerWatchSessionId) => void;
  toggleAction: (formData: FormData) => void;
  toggleError: string | null;
  readingDraft: BibleReadingDraft;
  readingAction: (formData: FormData) => void;
  readingError: string | null;
}) {
  return (
    <Dialog
      open={dateKey !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent>
        {dateKey ? (
          <>
            <DialogHeader>
              <DialogTitle>{formatDialogDate(dateKey)}</DialogTitle>
              <DialogDescription>
                Log your Prayer Watch attendance or Bible reading for this day.
              </DialogDescription>
            </DialogHeader>

            <DayTabs activeTab={activeTab} onChange={onTabChange} />

            {activeTab === "prayer" ? (
              <PrayerTabForm
                dateKey={dateKey}
                attendanceRecords={attendanceRecords}
                selectedSession={selectedSession}
                onSelectSession={onSelectSession}
                formAction={toggleAction}
                error={toggleError}
              />
            ) : (
              <BibleReadingForm
                dateKey={dateKey}
                draft={readingDraft}
                formAction={readingAction}
                error={readingError}
              />
            )}
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
