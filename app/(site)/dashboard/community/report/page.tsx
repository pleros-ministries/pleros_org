import { canAccessReporting } from "@/lib/community/reporting-access";
import { redirect } from "next/navigation";

import { DailyReportSections } from "@/components/community/report/daily-report-sections";
import { reportingV3Enabled } from "@/lib/db/queries/reporting-v3-gate";
import { listReportContactChoices } from "@/lib/db/queries/private-ministry-contacts";
import { getOwnMeetingReports, getOwnNoReasons, listOwnVenues } from "@/lib/db/queries/report-answers";
import { dailyReportingEnabled, getOwnDailyDeclarations, getOwnMeetingDetails } from "@/lib/db/queries/daily-report-declarations";
import { getAppSession } from "@/lib/app-session";
import {
  getCommunityContext,
} from "@/lib/community/context";
import { activityLines, isDateKey, reportableDateKeys } from "@/lib/community/ministry-report";
import {
  getDayActivity,
  listActivitiesForDay,
} from "@/lib/db/queries/ministry-activities";
import { lagosToday } from "@/lib/sogp/daily-date";
import { getOwnSharedMeetingDetails } from "@/lib/db/queries/shared-church-meetings";
import { getOwnReportWeek } from "@/lib/db/queries/own-report-week";
import { getBibleDay, getTeachingReport, listMinistryDetails, reportPopupsReady } from "@/lib/db/queries/report-popups";
import { getOwnMinistryReportV3 } from "@/lib/db/queries/ministry-report-v3";
import { ministryEdit, type MinistryEdit } from "@/lib/community/report-popups";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";
import { listPrayerOtherTimes } from "@/lib/db/queries/prayer-watch";
import { getNaturalAssignmentSummary } from "@/lib/db/queries/natural-assignment";
import { getOnlineMinistry } from "@/lib/db/queries/online-ministry";
import { getSeenBy } from "@/lib/db/queries/report-seen";
import { getActiveSogpJourney } from "@/lib/db/queries/sogp-journey";
import { getOwnSogpLearning } from "@/lib/db/queries/sogp-learning";
import { homeSogpToday, todaysSogpTrack } from "@/lib/dashboard/home";
import { isPlanPath } from "@/lib/sogp/learning-input";

// Reads the session on every request (Cache Components).
export const instant = false;

/** Saved evangelism and discipleship reports that reopen in their pop-up; legacy activities keep the older edit page. */
async function loadMinistryEdits(userId: string, activities: MemberActivity[]): Promise<Record<number, MinistryEdit>> {
  const ids = activities.filter(row => row.kind === "outreach" || row.kind === "follow_up").map(row => row.id);
  if (!ids.length) return {};
  const [reports, details] = await Promise.all([
    Promise.all(ids.map(id => getOwnMinistryReportV3(userId, id).catch(() => null))),
    listMinistryDetails(ids).catch(() => ({} as Awaited<ReturnType<typeof listMinistryDetails>>)),
  ]);
  const edits: Record<number, MinistryEdit> = {};
  for (const report of reports) {
    const edit = report ? ministryEdit(report.activity, report.entry, report.contacts, details[report.activity.id]) : null;
    if (edit) edits[edit.activityId] = edit;
  }
  return edits;
}

export default async function MinistryReportRoute({
  searchParams,
}: {
  searchParams: Promise<{ day?: string }>;
}) {
  const [session, ctx] = await Promise.all([getAppSession(), getCommunityContext()]);
  if (!session) redirect("/login?returnTo=/dashboard/community/report");

  if (!ctx || !(await canAccessReporting(ctx))) redirect("/sogp/enrol");

  const today = lagosToday();
  const days = reportableDateKeys(today);
  const { day } = await searchParams;
  const selected = isDateKey(day) && day <= today ? day : today;

  // The one-page report embeds the ministry and meeting forms, so their choices load here too.
  const inline = reportingV3Enabled() && days.includes(selected);
  const plerosRead = getDayActivity(ctx.userId, selected);
  const activitiesRead = listActivitiesForDay(ctx.userId, selected);
  const [activities, edits, pleros, declarations, meetingDetails, sharedDetails, week, contacts, noReasons, meetingReports, venues, popupsReady, bibleDay, teaching, prayerTimes, assignment, online, journey, learning, seenBy] = await Promise.all([
    activitiesRead,
    inline ? activitiesRead.then(list => loadMinistryEdits(ctx.userId, list)).catch((): Record<number, MinistryEdit> => ({})) : Promise.resolve<Record<number, MinistryEdit>>({}),
    plerosRead,
    getOwnDailyDeclarations(ctx.userId, selected),
    getOwnMeetingDetails(ctx.userId, selected),
    getOwnSharedMeetingDetails(ctx.userId, selected),
    // All eight reportable days, one ring each (user, 12 December 2026).
    getOwnReportWeek(ctx.userId, days).catch(() => null),
    inline ? listReportContactChoices(ctx.userId).catch(() => []) : Promise.resolve([]),
    // Yes or No answers and the meetings pop-up (migration 0075).
    getOwnNoReasons(ctx.userId, selected).catch(() => ({})),
    getOwnMeetingReports(ctx.userId, selected).catch(() => []),
    inline ? listOwnVenues(ctx.userId).catch(() => []) : Promise.resolve([]),
    // Report pop-ups (migration 0068): Bible plan and Teaching note.
    reportPopupsReady().catch(() => false),
    plerosRead.then(day => getBibleDay(ctx.userId, selected, day.bible)).catch(() => undefined),
    getTeachingReport(ctx.userId, selected).catch(() => null),
    // Times prayed under Another time (migration 0071).
    listPrayerOtherTimes(ctx.userId, selected).catch(() => [] as string[]),
    // Natural assignment under Other reports (migration 0073).
    getNaturalAssignmentSummary(ctx.userId, selected).catch(() => undefined),
    // Online ministry (migration 0085); hidden if it can't be read.
    getOnlineMinistry(ctx.userId, selected).catch(() => undefined),
    // The day's Doctrinal teaching and its quiz, for Hearing the word and Assessment as on You Home.
    getActiveSogpJourney(ctx.userId).catch(() => null),
    // The path: the podcast path has no Assessment, as on You Home.
    getOwnSogpLearning(ctx.userId).catch(() => null),
    getSeenBy(ctx.userId, [selected]).then(byDay => byDay.get(selected) ?? []).catch(() => []),
  ]);
  // Today's teaching is chosen as You Home chooses it (after the cohort, the first still to catch up); an
  // earlier day keeps its own track. The podcast path has none.
  const track = isPlanPath(learning?.path) ? null
    : selected === today ? (journey ? todaysSogpTrack(journey.days, today) : null)
    : journey?.days.find(entry => entry.dateKey === selected)?.track ?? null;
  // The tick shows whether it's been heard; whether it counts today is Home's own answer (one heard on an
  // earlier day doesn't), so the two pages agree (14 December 2026: My reports showed 1 of 8, Home 0 of 8).
  const homeTeaching = selected === today && journey && !isPlanPath(learning?.path) ? homeSogpToday(journey.days, today).teaching : null;
  const lesson = track?.accessible ? { lessonId: track.lessonId, title: track.title, href: `/dashboard/sogp/course/day/${track.dayNumber}`, heard: track.audioListened, heardEarlier: Boolean(homeTeaching && track.audioListened && !homeTeaching.done), assessed: track.assessmentComplete } : null;

  return (
    <DailyReportSections
      inline={inline}
      contacts={contacts}
      noReasons={noReasons}
      meetingReports={meetingReports}
      venues={venues}
      today={today}
      days={days}
      selected={selected}
      activities={activities}
      edits={edits}
      declarations={declarations}
      meetingDetails={[...meetingDetails, ...sharedDetails]}
      enabled={dailyReportingEnabled()}
      pleros={activityLines(pleros)}
      devotion={{ prayerWatch: pleros.prayerWatch, prayerTimes, bible: pleros.bible }}
      week={week}
      popupsReady={popupsReady}
      bibleDay={bibleDay}
      teaching={teaching}
      assignment={assignment}
      online={online}
      lesson={lesson}
      seenBy={seenBy}
    />
  );
}
