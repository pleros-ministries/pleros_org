import type { PrayerWatchCalendarCell, PrayerWatchSessionId } from "@/lib/prayer-watch";

export const WEEKDAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const INITIAL_TOGGLE_STATE = { error: null as string | null };
export const INITIAL_READING_STATE = { error: null as string | null };

export type PrayerWatchTab = "prayer" | "bible";

export type BibleReadingLog = {
  dateKey: string;
  chaptersRead: number;
  currentBook: string;
  currentChapter: number;
};

export type AttendanceRecord = {
  dateKey: string;
  session: "unspecified" | PrayerWatchSessionId;
};

export type PrayerWatchPageProps = {
  year: number;
  month: number;
  todayKey: string;
  initialDateKey?: string | null;
  initialTab?: PrayerWatchTab;
  attendanceRecords: AttendanceRecord[];
  bibleReadingLogs: BibleReadingLog[];
};

// The date key is a calendar day, so it's formatted in UTC: the same on the server and in every browser.
const dialogDateFormat = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "long",
  day: "numeric",
  timeZone: "UTC",
});

export function formatDialogDate(dateKey: string): string {
  const [year, month, day] = dateKey.split("-").map(Number);
  return dialogDateFormat.format(new Date(Date.UTC(year, month - 1, day)));
}

export function cellClasses(cell: PrayerWatchCalendarCell): string {
  if (!cell.inCurrentMonth) {
    return "pointer-events-none border-transparent bg-transparent";
  }

  if (cell.state === "attended") {
    return "border-transparent bg-[var(--color-brand-green)] text-white hover:brightness-95";
  }

  if (cell.state === "future") {
    return "border-transparent bg-[rgba(6,16,86,0.03)] text-[rgba(6,16,86,0.28)]";
  }

  return "border-transparent bg-[rgba(6,16,86,0.06)] text-[var(--color-text-muted)] hover:bg-[rgba(6,16,86,0.1)]";
}

export function hasLoggedSession(
  records: AttendanceRecord[],
  dateKey: string,
  session: PrayerWatchSessionId,
): boolean {
  return records.some((record) => record.dateKey === dateKey && record.session === session);
}
