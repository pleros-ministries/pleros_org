import type { Metadata } from "next";

import { NaturalAssignmentPage } from "@/components/community/report/natural-assignment-page";
import { isDateKey } from "@/lib/community/ministry-report";
import { lagosToday } from "@/lib/sogp/daily-date";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Natural assignment" };

/** The optional natural assignment report for one day, from My reports. */
export default async function ReportNaturalAssignmentPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { day } = await searchParams;
  const back = isDateKey(day) && day < lagosToday() ? `/dashboard/community/report?day=${day}` : "/dashboard/community/report";
  return <NaturalAssignmentPage day={day} path="/dashboard/community/report/assignment" home={back} />;
}
