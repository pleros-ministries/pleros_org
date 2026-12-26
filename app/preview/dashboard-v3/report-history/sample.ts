// Sample data only: made-up days, the same every time, so any range adds up. "Today" is Friday 18 December 2026.
export const TODAY = "2026-12-18";
export const FIRST = "2026-10-01";

export type SampleDay = { key: string; reported: string | null; share: number; prayer: number; chapters: number; heard: boolean; online: boolean; reached: number; saved: number; followedUp: number; meetings: number };

const DAY = 86_400_000;
export const toDate = (key: string) => new Date(`${key}T00:00:00Z`);
export const toKey = (date: Date) => date.toISOString().slice(0, 10);
export const shift = (key: string, by: number) => toKey(new Date(toDate(key).getTime() + by * DAY));
export const daysBetween = (from: string, to: string) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY) + 1;
/** Monday of the week a day is in. */
export const monday = (key: string) => shift(key, -((toDate(key).getUTCDay() + 6) % 7));
export const monthStart = (key: string) => `${key.slice(0, 8)}01`;
export const monthEnd = (key: string) => { const date = toDate(monthStart(key)); date.setUTCMonth(date.getUTCMonth() + 1); return shift(toKey(date), -1); };
export const addMonths = (key: string, by: number) => { const date = toDate(monthStart(key)); date.setUTCMonth(date.getUTCMonth() + by); return toKey(date); };
export const earlier = (a: string, b: string) => a < b ? a : b;
export const later = (a: string, b: string) => a > b ? a : b;

const MISSED = new Set(["2026-12-09", "2026-12-04", "2026-12-06", "2026-11-29", "2026-11-21", "2026-11-12", "2026-11-08", "2026-11-03", "2026-10-31", "2026-10-25", "2026-10-18", "2026-10-11", "2026-10-07", "2026-10-04", "2026-10-02"]);

const ALL: SampleDay[] = Array.from({ length: daysBetween(FIRST, TODAY) }, (_, index) => {
  const key = shift(FIRST, index);
  const missed = MISSED.has(key);
  const weekday = toDate(key).getUTCDay();
  const reached = !missed && (weekday === 6 || weekday === 3) ? 2 + (index % 3) : 0;
  return {
    key, reported: missed || key === TODAY ? null : `${8 + (index % 2)}:${String((index * 17) % 60).padStart(2, "0")} pm`, share: key === TODAY ? .75 : missed ? (index % 2 ? .4 : 0) : 1,
    prayer: missed ? index % 2 : 2 + (index % 2), chapters: missed ? 0 : 2 + (index % 3 === 0 ? 1 : 0), heard: !missed && index % 7 !== 2, online: !missed && index % 2 === 0,
    reached, saved: reached === 4 ? 1 : 0, followedUp: missed || index % 3 ? 0 : 1 + (index % 2), meetings: !missed && (weekday === 0 || weekday === 4) ? 1 : 0,
  };
});

export const daysIn = (from: string, to: string) => ALL.filter(day => day.key >= from && day.key <= to);

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;
export function totals(days: SampleDay[]) {
  const sum = (pick: (day: SampleDay) => number) => days.reduce((total, day) => total + pick(day), 0);
  const count = days.length;
  const reached = sum(day => day.reached), saved = sum(day => day.saved), followedUp = sum(day => day.followedUp), meetings = sum(day => day.meetings);
  return {
    count, reported: days.filter(day => day.reported).length, reached, saved, followedUp, meetings,
    rows: [
      ["Prayer Watch", `${sum(day => day.prayer)} of ${count * 3} watches`],
      ["Bible reading", `${days.filter(day => day.chapters).length} of ${count} days · ${plural(sum(day => day.chapters), "chapter", "chapters")}`],
      ["Hearing the word", `${days.filter(day => day.heard).length} of ${count} days`],
      ["Online ministry", `${days.filter(day => day.online).length} of ${count} days`],
      ["Evangelism", reached ? `${plural(reached, "person", "people")} reached${saved ? ` · ${saved} saved` : ""}` : "No one reached"],
      ["Discipleship", followedUp ? `${plural(followedUp, "person", "people")} followed up` : "No one followed up"],
      ["Meetings", `${meetings} attended`],
    ] as [string, string][],
  };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const monthName = (key: string) => MONTHS[toDate(key).getUTCMonth()];
export const dayNumber = (key: string) => toDate(key).getUTCDate();
export const weekdayName = (key: string) => WEEKDAYS[toDate(key).getUTCDay()];
export const dayLabel = (key: string) => `${dayNumber(key)} ${monthName(key)}`;
/** "7 to 13 December", "28 November to 4 December", "18 December". */
export const rangeLabel = (from: string, to: string) => from === to ? dayLabel(from) : from.slice(0, 7) === to.slice(0, 7) ? `${dayNumber(from)} to ${dayLabel(to)}` : `${dayLabel(from)} to ${dayLabel(to)}`;
