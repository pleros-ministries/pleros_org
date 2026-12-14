import { redirect } from "next/navigation";

import { NaturalAssignment } from "@/components/community/report/natural-assignment";
import { getAppSession } from "@/lib/app-session";
import { getCommunityContext } from "@/lib/community/context";
import { isDateKey, reportableDateKeys } from "@/lib/community/ministry-report";
import { canAccessReporting } from "@/lib/community/reporting-access";
import { dateKeyLabel } from "@/lib/community/time";
import { getNaturalAssignment } from "@/lib/db/queries/natural-assignment";
import { lagosToday } from "@/lib/sogp/daily-date";

const lagosHourFormat = new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Africa/Lagos" });

/**
 * The optional natural assignment for one day. It opens from You Home (`/dashboard/assignment`, so it stays in You,
 * Pastor, 12 December 2026) and from My reports (`/dashboard/community/report/assignment`); `home` is where it falls back to.
 */
export async function NaturalAssignmentPage({ day, path, home }: { day?: string; path: string; home: string }) {
  const [session, ctx] = await Promise.all([getAppSession(), getCommunityContext()]);
  if (!session) redirect(`/login?returnTo=${path}`);
  if (!ctx || !(await canAccessReporting(ctx))) redirect("/sogp/enrol");
  const today = lagosToday();
  const selected = isDateKey(day) && day <= today ? day : today;
  const assignment = await getNaturalAssignment(ctx.userId, selected);
  if (!assignment) redirect(home);
  // Evening, or a day already reviewed, opens on End of day; otherwise on the plan.
  const hour = Number(lagosHourFormat.format(new Date()));
  const reviewed = assignment.goals.some(goal => goal.outcome);
  const stage = reviewed || selected < today || (hour >= 17 && assignment.goals.length) ? "review" : "plan";
  return <NaturalAssignment key={selected} initial={assignment} writable={reportableDateKeys(today).includes(selected)} initialStage={stage}
    dateLabel={`${selected === today ? "Today · " : ""}${dateKeyLabel(selected)}`} />;
}
