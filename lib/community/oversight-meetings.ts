/**
 * Meetings held (Pastor, 29 December 2026): the meetings people under you, and you, said they led.
 * Pure, shared by the query, the page and the tests.
 */
import { activityKindLabel, type ActivityKind } from "./ministry-activities";
import { clockLabel, durationLabel, meetingMinutes } from "./meeting-report";

export type LedMeetingRow = {
  activityId: number; userId: string; day: string; kind: ActivityKind; title: string | null; location: string | null;
  startsAt: string | null; endsAt: string | null; workers: number | null; members: number | null;
};
export type HeldMeeting = { id: number; day: string; kind: string; prayer: boolean; leaderId: string; leader: string; group: string | null; time: string | null; length: string | null; venue: string | null; taught: string | null; workers: number; members: number };
export type MeetingGroup = { key: string; name: string; meetings: HeldMeeting[] };

type Person = { name: string; groupName: string | null };

/** Newest day first, then by start time. */
export function heldMeetings(rows: LedMeetingRow[], people: Map<string, Person>, viewerId: string): HeldMeeting[] {
  const start = (row: LedMeetingRow) => row.startsAt ?? "99";
  return [...rows].sort((a, b) => b.day.localeCompare(a.day) || start(a).localeCompare(start(b)) || a.activityId - b.activityId).map(row => {
    const yours = row.userId === viewerId, person = people.get(row.userId);
    const [from, to] = [row.startsAt?.slice(0, 5), row.endsAt?.slice(0, 5)];
    return {
      id: row.activityId, day: row.day, kind: activityKindLabel(row.kind), prayer: row.kind === "prayer_meeting",
      leaderId: row.userId, leader: yours ? "You" : person?.name ?? "Member", group: yours ? null : person?.groupName ?? null,
      time: from && to ? `${clockLabel(from)} to ${clockLabel(to)}` : null, length: from && to ? durationLabel(meetingMinutes(from, to)) : null,
      venue: row.location, taught: row.kind === "teaching_meeting" ? row.title : null, workers: row.workers ?? 0, members: row.members ?? 0,
    };
  });
}

/** The same meetings under each type or each leader (by person, since two can share a name), A to Z. */
export function groupMeetings(meetings: HeldMeeting[], by: "type" | "leader"): MeetingGroup[] {
  const groups = new Map<string, MeetingGroup>();
  for (const meeting of meetings) {
    const key = by === "type" ? meeting.kind : meeting.leaderId;
    const group = groups.get(key) ?? { key, name: by === "type" ? meeting.kind : meeting.leader, meetings: [] };
    group.meetings.push(meeting);
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.name.localeCompare(b.name));
}
