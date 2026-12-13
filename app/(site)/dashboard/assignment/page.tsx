import type { Metadata } from "next";

import { NaturalAssignmentPage } from "@/components/community/report/natural-assignment-page";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Natural assignment" };

/** The optional natural assignment from You Home: it stays in You and steps back to Home (Pastor, 12 December 2026). */
export default async function HomeNaturalAssignmentPage({ searchParams }: { searchParams: Promise<{ day?: string }> }) {
  const { day } = await searchParams;
  return <NaturalAssignmentPage day={day} path="/dashboard/assignment" home="/dashboard" />;
}
