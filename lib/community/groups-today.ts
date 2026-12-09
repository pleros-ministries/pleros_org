import { fullNameOf } from "@/lib/community/visibility";

/** The bits of a person in your oversight that "Your groups today" needs. */
/** `depth` 1 is someone in a group you lead; deeper is further down your oversight tree. */
export type GroupsTodayPerson = { userId: string; name: string; groupName: string | null; reportedToday: boolean; silentDays: number; depth?: number };

export type GroupsToday = {
  /** Up to three who have reported, for the names and avatars. */
  sent: string[];
  sentCount: number;
  total: number;
  /** Up to three still to report, longest silent first. */
  others: Array<{ userId: string; name: string; groupName: string | null; silentDays: number }>;
  othersCount: number;
};

const SHOWN = 3;

/**
 * Community Home's "Your groups today" (user, 2 December 2026): who in your
 * groups has sent today's report, and a few of the others to check on. Every
 * group report is a tap away, so it never lists everyone.
 */
export function summariseGroupsToday(people: GroupsTodayPerson[]): GroupsToday | null {
  if (!people.length) return null;
  const sent = people.filter(person => person.reportedToday);
  const others = people.filter(person => !person.reportedToday).sort((a, b) => b.silentDays - a.silentDays || a.name.localeCompare(b.name));
  return {
    sent: sent.slice(0, SHOWN).map(person => fullNameOf(person.name)),
    sentCount: sent.length,
    total: people.length,
    others: others.slice(0, SHOWN).map(person => ({ userId: person.userId, name: fullNameOf(person.name), groupName: person.groupName, silentDays: person.silentDays })),
    othersCount: others.length,
  };
}

/** "Ada Bello and Tolu Ade sent their reports", "… and 3 others …", or the all and none cases. */
export function sentLine(summary: Pick<GroupsToday, "sent" | "sentCount" | "total">) {
  if (!summary.sentCount) return "No one has reported yet today";
  if (summary.sentCount === summary.total) return summary.total === 1 ? `${summary.sent[0]} has reported today` : "Everyone has reported today";
  if (summary.sentCount === 1) return `${summary.sent[0]} sent their report`;
  if (summary.sentCount === 2) return `${summary.sent[0]} and ${summary.sent[1]} sent their reports`;
  const rest = summary.sentCount - 2;
  return `${summary.sent[0]}, ${summary.sent[1]} and ${rest} ${rest === 1 ? "other" : "others"} sent their reports`;
}
