"use server";

import { revalidatePath } from "next/cache";

import { getAppSession } from "@/lib/app-session";
import { lastWeek } from "@/lib/community/report-card";
import { saveReportCardView } from "@/lib/db/queries/report-card";
import { lagosToday } from "@/lib/sogp/daily-date";

/** Last week's report card was closed or opened by the signed-in person; any other week is left alone. */
export async function saveReportCardViewAction(weekStart: string, opened: boolean): Promise<void> {
  const session = await getAppSession();
  if (!session || weekStart !== lastWeek(lagosToday()).from) return;
  await saveReportCardView(session.user.id, opened === true);
  if (opened) revalidatePath("/dashboard");
}
