/**
 * Report history (user, 26 December 2026): every week or every month since someone's first report, or any
 * dates they choose, each opening to what they did and its days. Pure rules shared by the pages, the
 * preview and the tests. Weeks run Monday to Sunday; days are Lagos date keys.
 */
import { reportTime } from "@/lib/community/oversight-reports";
import { shiftDate } from "@/lib/sogp/daily-date";
import { daysInRange, isDateKey } from "./ministry-report";

export const HISTORY_PATH = "/dashboard/community/report/history";

/** One day: how much of its report was answered, and when it was finished (ISO) if it was. */
export type ReportDay = { key: string; share: number; at: string | null };
export type HistoryView = "weeks" | "months";
/** A stretch of days. `from` and `to` are its whole length; the page clamps them to the days that count. */
export type HistoryPeriod = { from: string; to: string; kind: "week" | "month" | "dates" };

const utc = (key: string) => new Date(`${key}T00:00:00Z`);
const format = (options: Intl.DateTimeFormatOptions) => { const fmt = new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }); return (key: string) => fmt.format(utc(key)); };
export const monthName = format({ month: "long" });
export const weekdayName = format({ weekday: "long" });
export const dayLabel = format({ day: "numeric", month: "long" });
export const dayNumber = (key: string) => utc(key).getUTCDate();

/** Monday first: 0 for Monday, 6 for Sunday. */
export const weekdayIndex = (key: string) => (utc(key).getUTCDay() + 6) % 7;
export const mondayOf = (key: string) => shiftDate(key, -weekdayIndex(key));
export const monthStartOf = (key: string) => `${key.slice(0, 8)}01`;
export const addMonths = (key: string, by: number) => {
  const date = utc(monthStartOf(key));
  date.setUTCMonth(date.getUTCMonth() + by);
  return date.toISOString().slice(0, 10);
};
export const monthEndOf = (key: string) => shiftDate(addMonths(key, 1), -1);
const later = (a: string, b: string) => a > b ? a : b;
const earlier = (a: string, b: string) => a < b ? a : b;

/** "7 to 13 December", "28 November to 4 December", "18 December"; years when the two differ. */
export function rangeLabel(from: string, to: string) {
  if (from === to) return dayLabel(from);
  if (from.slice(0, 4) !== to.slice(0, 4)) return `${dayLabel(from)} ${from.slice(0, 4)} to ${dayLabel(to)} ${to.slice(0, 4)}`;
  return from.slice(0, 7) === to.slice(0, 7) ? `${dayNumber(from)} to ${dayLabel(to)}` : `${dayLabel(from)} to ${dayLabel(to)}`;
}

/** What a stretch of days is: a whole month, a whole Monday to Sunday, or chosen dates. */
export function periodOf(from: string, to: string): HistoryPeriod {
  if (from === monthStartOf(from) && to === monthEndOf(from)) return { from, to, kind: "month" };
  if (from === mondayOf(from) && to === shiftDate(from, 6)) return { from, to, kind: "week" };
  return { from, to, kind: "dates" };
}

/** The address part for a stretch of days, and back again; null when it isn't one. */
export const periodSlug = (period: { from: string; to: string }) => `${period.from}_${period.to}`;
export function parsePeriod(slug: string): HistoryPeriod | null {
  const [from, to, ...rest] = slug.split("_");
  return !rest.length && isDateKey(from) && isDateKey(to) && from <= to ? periodOf(from, to) : null;
}

/** The days of a period that count: from someone's first report to today; null when none do. */
export function countedDays(period: { from: string; to: string }, first: string, today: string) {
  const from = later(period.from, first), to = earlier(period.to, today);
  return from <= to ? { from, to } : null;
}

/** "This week", "Last week", "November", "October 2025", or its dates. */
export function periodTitle(period: HistoryPeriod, today: string) {
  if (period.kind === "month") {
    if (period.from === monthStartOf(today)) return "This month";
    return period.from.slice(0, 4) === today.slice(0, 4) ? monthName(period.from) : `${monthName(period.from)} ${period.from.slice(0, 4)}`;
  }
  if (period.kind === "week") {
    if (period.from === mondayOf(today)) return "This week";
    if (period.from === shiftDate(mondayOf(today), -7)) return "Last week";
  }
  return rangeLabel(period.from, period.to);
}

/** Every week, or every month, from today's back to the first report's, newest first. */
export function periodsSince(view: HistoryView, first: string, today: string): HistoryPeriod[] {
  const list: HistoryPeriod[] = [];
  if (view === "months") for (let from = monthStartOf(today); from >= monthStartOf(first); from = addMonths(from, -1)) list.push({ from, to: monthEndOf(from), kind: "month" });
  else for (let from = mondayOf(today); from >= mondayOf(first); from = shiftDate(from, -7)) list.push({ from, to: shiftDate(from, 6), kind: "week" });
  return list;
}

/** A longer period's weeks, newest first, each cut to the period's own days so they add up to it. */
export function weeksWithin(from: string, to: string) {
  const weeks: { from: string; to: string }[] = [];
  for (let start = mondayOf(to); start >= mondayOf(from); start = shiftDate(start, -7)) weeks.push({ from: later(start, from), to: earlier(shiftDate(start, 6), to) });
  return weeks;
}

/** Up to a fortnight lists its days; longer lists its weeks. */
export const LISTS_DAYS_UP_TO = 14;
export const listsDays = (from: string, to: string) => daysInRange(from, to) <= LISTS_DAYS_UP_TO;

export function reportedIn(days: ReportDay[], from: string, to: string) {
  const within = days.filter(day => day.key >= from && day.key <= to);
  return { reported: within.filter(day => day.at).length, count: within.length };
}
export const reportedLine = ({ reported, count }: { reported: number; count: number }) => `${reported} of ${count} ${count === 1 ? "day" : "days"} reported`;

const lagosDay = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit" });
/** "Reported · 8:42 pm", or the date when it was finished on a later day: "Reported · 10 December". */
export function reportedAt(day: { key: string; at: string }) {
  const finished = lagosDay.format(new Date(day.at));
  return `Reported · ${finished === day.key ? reportTime(day.at) : dayLabel(finished)}`;
}
