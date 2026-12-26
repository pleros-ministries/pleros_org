import { shiftDate } from "@/lib/sogp/daily-date";

/**
 * What counts as an update in Oversight (user, 26 December 2026): something that
 * changed for someone you lead directly, that you can act on, sent once and gone
 * when it's resolved. Three only: someone stopped reporting, a question is waiting
 * for an answer, someone left. Joining is the bell's; falling behind in SOGP and
 * people who never reported aren't updates.
 */

export type OversightUpdate = {
  /** Names the event, not the person, so one ticked off stays off until it happens again. */
  key: string;
  kind: "silent" | "question" | "left";
  title: string;
  detail: string;
  href: string;
  /** When it started, for ordering. */
  at: string;
  done: boolean;
};

/** Whole days missed before someone counts as having stopped. */
export const QUIET_DAYS = 3;
/** How far back to look for their last report; longer ago isn't news. */
export const QUIET_LOOKBACK_DAYS = 30;
/** Questions to you show after a day; `group-oversight.ts` holds the 3 days a leader you lead gets. */
export const OWN_QUESTION_WAIT_DAYS = 1;
export const LEFT_DAYS = 7;

const OVERSIGHT_PATH = "/dashboard/community/oversight";
export const groupQuestionsHref = (groupId: number) => `/dashboard/community/discipleship/${groupId}?tab=checkins`;

const dayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" });
/** "Friday 27 November" */
export const longDay = (at: string) => dayFormat.format(new Date(at)).replace(",", "");
const line = (...parts: Array<string | null | undefined>) => parts.filter(Boolean).join(" · ");
const questions = (n: number) => n === 1 ? "1 question" : `${n} questions`;

/** The day someone last reported when they've since missed three whole days; null when they haven't stopped, or never reported. */
export function stoppedAfter(reportedDays: Iterable<string>, today: string): string | null {
  const last = [...reportedDays].sort().at(-1);
  // Today isn't over, so it never counts as missed.
  return last && last < shiftDate(today, -QUIET_DAYS) ? last : null;
}

export type OwnWaitingQuestions = { groupId: number; groupName: string; waiting: number; oldestAt: string; latestId: number };

export function buildOversightUpdates(input: {
  today: string;
  /** Set when looking at someone else's groups. */
  underId: string | null;
  people: Array<{ userId: string; name: string; groupName: string | null; reportedDays: Iterable<string> }>;
  own: OwnWaitingQuestions[];
  leaders: Array<{ userId: string; name: string; waiting: number; oldestAt: string; latestId: number }>;
  left: Array<{ membershipId: number; name: string; groupId: number; groupName: string; at: string }>;
  done: ReadonlySet<string>;
}): OversightUpdate[] {
  const updates: Array<Omit<OversightUpdate, "done">> = [];
  for (const row of input.own) updates.push({
    key: `asked:${row.groupId}:${row.latestId}`, kind: "question",
    title: `${questions(row.waiting)} for you to answer`,
    detail: line(row.groupName, `${row.waiting === 1 ? "Asked" : "Oldest asked"} ${longDay(row.oldestAt)}`),
    href: groupQuestionsHref(row.groupId), at: row.oldestAt,
  });
  for (const row of input.leaders) updates.push({
    key: `questions:${row.userId}:${row.latestId}`, kind: "question",
    title: `${row.name} has ${questions(row.waiting)} to answer`,
    detail: line("From their group", `${row.waiting === 1 ? "Asked" : "Oldest asked"} ${longDay(row.oldestAt)}`),
    href: `${OVERSIGHT_PATH}/questions`, at: row.oldestAt,
  });
  for (const person of input.people) {
    const last = stoppedAfter(person.reportedDays, input.today);
    if (!last) continue;
    const at = `${last}T12:00:00.000Z`;
    updates.push({
      key: `quiet:${person.userId}:${last}`, kind: "silent", title: `${person.name} has stopped reporting`,
      detail: line(`Last report ${longDay(at)}`, person.groupName), href: `/dashboard/church/${encodeURIComponent(person.userId)}`, at,
    });
  }
  for (const row of input.left) updates.push({
    key: `left:${row.membershipId}`, kind: "left", title: `${row.name} left ${row.groupName}`, detail: longDay(row.at),
    href: input.underId ? `${OVERSIGHT_PATH}?under=${encodeURIComponent(input.underId)}&group=${row.groupId}` : `/dashboard/community/discipleship/${row.groupId}`, at: row.at,
  });
  // Oldest first, so they can be worked through in order.
  return updates.map(update => ({ ...update, done: input.done.has(update.key) }))
    .sort((a, b) => a.at.localeCompare(b.at) || a.title.localeCompare(b.title));
}

export const isOversightUpdateKey = (key: string) => /^(quiet|questions|asked|left):[\w:-]{1,100}$/.test(key);
