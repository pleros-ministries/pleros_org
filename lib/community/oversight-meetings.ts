/**
 * Meetings held (Pastor, 29 December 2026): the day's meetings across your groups, from the reports of
 * those who led them, and who said they attended one. A report never says which meeting someone attended,
 * so the two lists stay apart. Pure, shared by the query, the page and the tests.
 */
import { activityKindLabel, type ActivityKind } from "./ministry-activities";
import { clockLabel, durationLabel, meetingMinutes } from "./meeting-report";

export type MeetingRow = {
  activityId: number; userId: string; kind: ActivityKind; title: string | null; location: string | null;
  /** Null on older reports, which said neither. */
  role: "led" | "attended" | null; startsAt: string | null; endsAt: string | null;
  workers: number | null; members: number | null; brought: number | null;
};
export type HeldMeeting = { id: number; kind: string; prayer: boolean; leader: string; yours: boolean; group: string | null; time: string | null; length: string | null; venue: string | null; taught: string | null; workers: number; members: number };
export type MeetingsDay = { held: HeldMeeting[]; attended: { id: number; name: string; line: string }[] };

type Person = { name: string; groupName: string | null };

export function meetingsDay(rows: MeetingRow[], people: Map<string, Person>, viewerId: string): MeetingsDay {
  const start = (row: MeetingRow) => row.startsAt ?? "99";
  const held = rows.filter(row => row.role === "led").sort((a, b) => start(a).localeCompare(start(b)) || a.activityId - b.activityId).map((row): HeldMeeting => {
    const yours = row.userId === viewerId, person = people.get(row.userId);
    const [from, to] = [row.startsAt?.slice(0, 5), row.endsAt?.slice(0, 5)];
    return {
      id: row.activityId, kind: activityKindLabel(row.kind), prayer: row.kind === "prayer_meeting",
      leader: yours ? "you" : person?.name ?? "Member", yours, group: yours ? null : person?.groupName ?? null,
      time: from && to ? `${clockLabel(from)} to ${clockLabel(to)}` : null, length: from && to ? durationLabel(meetingMinutes(from, to)) : null,
      venue: row.location, taught: row.kind === "teaching_meeting" ? row.title : null, workers: row.workers ?? 0, members: row.members ?? 0,
    };
  });
  const attended = rows.filter(row => row.role !== "led" && row.userId !== viewerId).map(row => ({
    id: row.activityId, name: people.get(row.userId)?.name ?? "Member",
    line: [activityKindLabel(row.kind), row.brought ? `brought ${row.brought} ${row.brought === 1 ? "person" : "people"}` : null].filter(Boolean).join(" · "),
  })).sort((a, b) => a.name.localeCompare(b.name));
  return { held, attended };
}
