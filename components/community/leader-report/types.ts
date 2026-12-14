import type { MinistryNumbers } from "@/lib/community/ministry-report";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

/** One member's row in the day's ministry table. */
export type LeaderMinistryRow = {
  userId: string;
  name: string;
  activities: MemberActivity[];
  totals: MinistryNumbers;
};

/** One day of the group's ministry activities, for its assigned pastor and admins. */
export type LeaderMinistryDay = {
  today: string;
  dateKey: string;
  memberCount: number;
  /** Members who logged at least one activity that day. */
  rows: LeaderMinistryRow[];
};

/** The leader page's address for a group, and optionally a day. */
export function leaderReportHref(unitId: number | string, date?: string): string {
  const base = `/dashboard/community/leader?unitId=${unitId}`;
  return date ? `${base}&date=${date}` : base;
}

/**
 * Stable keys for rows that carry no id: the row's own text, plus a count for
 * repeats, so two joiners with the same first name and month never collide.
 */
export function textKeys<T>(items: T[], text: (item: T) => string): string[] {
  const seen = new Map<string, number>();
  return items.map((item) => {
    const base = text(item);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return `${base}#${count}`;
  });
}
