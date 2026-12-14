"use client";

import { useActionState, useState } from "react";

import {
  saveBibleReadingLogAction,
  togglePrayerWatchAttendanceAction,
} from "@/app/_actions/prayer-watch-actions";
import { buildPrayerWatchCalendar, type PrayerWatchSessionId } from "@/lib/prayer-watch";
import { DashboardPageFrame, DashboardPageHeader } from "@/components/dashboard/shared/page";

import { PrayerWatchCalendarPanel } from "./prayer-watch-page/calendar-panel";
import { PrayerWatchDayDialog } from "./prayer-watch-page/day-dialog";
import {
  INITIAL_READING_STATE,
  INITIAL_TOGGLE_STATE,
  type PrayerWatchPageProps,
  type PrayerWatchTab,
} from "./prayer-watch-page/helpers";
import { useBibleReadingDraft } from "./prayer-watch-page/use-bible-reading-draft";

export function PrayerWatchPage({
  year,
  month,
  todayKey,
  attendanceRecords,
  bibleReadingLogs,
  initialDateKey = null,
  initialTab = "prayer",
}: PrayerWatchPageProps) {
  const attendedDateKeys = [...new Set(attendanceRecords.map((record) => record.dateKey))];
  const cells = buildPrayerWatchCalendar({ year, month, attendedDateKeys, todayKey }).flat();
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(initialDateKey);
  const [activeTab, setActiveTab] = useState<PrayerWatchTab>(initialTab);
  const [selectedSession, setSelectedSession] = useState<PrayerWatchSessionId>("morning");
  const openDateKey =
    selectedDateKey && cells.some((cell) => cell.dateKey === selectedDateKey) ? selectedDateKey : null;
  const readingDraft = useBibleReadingDraft(bibleReadingLogs, initialDateKey, selectedDateKey);
  // Held here, not in the tab forms, so an error stays put while switching tabs.
  const [actionState, formAction] = useActionState(
    togglePrayerWatchAttendanceAction,
    INITIAL_TOGGLE_STATE,
  );
  const [readingActionState, readingFormAction] = useActionState(
    saveBibleReadingLogAction,
    INITIAL_READING_STATE,
  );

  function openDate(dateKey: string) {
    setActiveTab("prayer");
    setSelectedSession("morning");
    readingDraft.resetFor(dateKey);
    setSelectedDateKey(dateKey);
  }

  return (
    <section>
      <DashboardPageFrame className="grid max-w-[36rem] gap-6">

        <DashboardPageHeader title="Prayer Watch" />


        <PrayerWatchCalendarPanel
          year={year}
          month={month}
          cells={cells}
          daysLogged={attendedDateKeys.length}
          onOpenDate={openDate}
        />
      </DashboardPageFrame>

      <PrayerWatchDayDialog
        dateKey={openDateKey}
        onClose={() => setSelectedDateKey(null)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        attendanceRecords={attendanceRecords}
        selectedSession={selectedSession}
        onSelectSession={setSelectedSession}
        toggleAction={formAction}
        toggleError={actionState.error}
        readingDraft={readingDraft}
        readingAction={readingFormAction}
        readingError={readingActionState.error}
      />
    </section>
  );
}
