import type { PrayerWatchSessionId } from "./prayer-watch";

const LOGGABLE_PRAYER_WATCH_SESSIONS = new Set<PrayerWatchSessionId>([
  "morning",
  "afternoon",
  "evening",
]);

/**
 * "Another time" (user request, 20 October): prayer joined outside the three
 * sessions, stored as the `unspecified` session that older logs already use.
 */
export const PRAYER_WATCH_ANOTHER_TIME = { id: "unspecified", label: "Another time" } as const;
export type LoggablePrayerSessionId = PrayerWatchSessionId | typeof PRAYER_WATCH_ANOTHER_TIME.id;

/** A session someone can tick on My reports or the Prayer Watch page, including "Another time". */
export function isLoggablePrayerSession(value: string): value is LoggablePrayerSessionId {
  return value === PRAYER_WATCH_ANOTHER_TIME.id || isPrayerWatchSession(value);
}

export function isPrayerWatchSession(
  value: string,
): value is PrayerWatchSessionId {
  return LOGGABLE_PRAYER_WATCH_SESSIONS.has(value as PrayerWatchSessionId);
}

const clock = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" });

const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

/** A time of prayer as one value, "22:15-23:00"; one saved before ends were kept is "22:15". */
export const prayerTimeOf = (start: string, end?: string | null) => end ? `${start}-${end}` : start;
export const prayerTimeStart = (time: string) => time.slice(0, 5);

/** What's wrong with a start and end, or null. `end` is null when only the start matters. */
export function prayerTimeProblem(start: string, end: string | null): string | null {
  if (!CLOCK_TIME.test(start)) return "Choose when you started praying.";
  if (end === null) return null;
  if (!CLOCK_TIME.test(end)) return "Choose when you finished praying.";
  return start === end ? "The end needs to be later than the start." : null;
}

/** "10:15 to 11:00 pm", "11:30 am to 12:15 pm", or "10:15 pm" with no end. */
export function prayerTimeLabel(time: string) {
  const [start, end] = time.split("-").map(part => clock.format(new Date(`1970-01-01T${part}:00Z`)).replace(/\s/g, " ").toLowerCase()) as [string, string?];
  if (!end) return start;
  return `${start.slice(-2) === end.slice(-2) ? start.slice(0, -3) : start} to ${end}`;
}

/**
 * The day's sessions as one line, "morning, 10:15 to 11:00 pm", in the day's order.
 * Times saved under Another time replace the words "another time". Null when none.
 */
export function prayerSessionsLine(sessions: string[], times: string[] = []): string | null {
  const named = ["morning", "afternoon", "evening"].filter(id => sessions.includes(id));
  const other = times.length
    ? [...times].sort().map(prayerTimeLabel)
    : sessions.includes(PRAYER_WATCH_ANOTHER_TIME.id) ? ["another time"] : [];
  const parts = [...named, ...other];
  return parts.length ? parts.join(", ") : null;
}
