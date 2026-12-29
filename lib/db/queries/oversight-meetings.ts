import "server-only";

import { and, eq, inArray, notInArray } from "drizzle-orm";

import { meetingsDay, type MeetingsDay } from "@/lib/community/oversight-meetings";
import { db } from "@/lib/db";
import * as s from "@/lib/db/schema";

/** A day's meetings across people the caller has already found to be in the viewer's tree, and the viewer's own. */
export async function loadMeetingsDay(viewerId: string, people: { userId: string; name: string; groupName: string | null }[], day: string): Promise<MeetingsDay> {
  const rows = await db.select({
    activityId: s.ministryActivities.id, userId: s.ministryActivities.userId, kind: s.ministryActivities.kind, title: s.ministryActivities.title, location: s.ministryActivities.location,
    role: s.meetingReportDetails.role, startsAt: s.meetingReportDetails.startsAt, endsAt: s.meetingReportDetails.endsAt,
    workers: s.meetingReportDetails.workers, members: s.meetingReportDetails.members, brought: s.meetingReportDetails.peopleBrought,
  }).from(s.ministryActivities).leftJoin(s.meetingReportDetails, eq(s.meetingReportDetails.activityId, s.ministryActivities.id))
    .where(and(eq(s.ministryActivities.activityDate, day), notInArray(s.ministryActivities.kind, ["outreach", "follow_up"]), inArray(s.ministryActivities.userId, [viewerId, ...people.map(person => person.userId)])));
  return meetingsDay(rows, new Map(people.map(person => [person.userId, person])), viewerId);
}
