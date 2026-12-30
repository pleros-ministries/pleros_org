import "server-only";

import { and, eq, inArray, notInArray } from "drizzle-orm";

import { heldMeetings, type HeldMeeting } from "@/lib/community/oversight-meetings";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";

/** Meetings led on these days by people the caller has already found to be in the viewer's tree, and by the viewer. */
export async function loadHeldMeetings(viewerId: string, people: { userId: string; name: string; groupName: string | null }[], days: string[]): Promise<HeldMeeting[]> {
  const rows = await db.select({
    activityId: s.ministryActivities.id, userId: s.ministryActivities.userId, day: s.ministryActivities.activityDate, kind: s.ministryActivities.kind, title: s.ministryActivities.title, location: s.ministryActivities.location,
    startsAt: s.meetingReportDetails.startsAt, endsAt: s.meetingReportDetails.endsAt, workers: s.meetingReportDetails.workers, members: s.meetingReportDetails.members,
  }).from(s.ministryActivities).innerJoin(s.meetingReportDetails, eq(s.meetingReportDetails.activityId, s.ministryActivities.id))
    .where(and(eq(s.meetingReportDetails.role, "led"), inArray(s.ministryActivities.activityDate, days), notInArray(s.ministryActivities.kind, ["outreach", "follow_up"]), inArray(s.ministryActivities.userId, [viewerId, ...people.map(person => person.userId)])));
  return heldMeetings(rows.map(row => ({ ...row, day: String(row.day) })), new Map(people.map(person => [person.userId, person])), viewerId);
}
