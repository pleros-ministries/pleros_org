import type { Metadata } from "next";

import { NaturalAssignmentPage } from "@/components/community/report/natural-assignment-page";
import { DashboardFooter } from "@/components/dashboard/dashboard-footer";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Natural assignment" };

/** The optional natural assignment from You Home: it stays in You and steps back to Home (Pastor, 12 December 2026). */
export default async function HomeNaturalAssignmentPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { day } = await searchParams;
  // Outside Community's layout, so it sets the same padded column itself.
  return <>
    <div className="site-shell-page sogp-shell-page pb-10 pt-4">
      <div className="mx-auto w-full min-w-0 max-w-[48rem]">
        <NaturalAssignmentPage day={day} path="/dashboard/assignment" home="/dashboard" />
      </div>
    </div>
    <DashboardFooter />
  </>;
}
