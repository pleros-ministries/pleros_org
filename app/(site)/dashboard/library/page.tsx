import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LibraryHome } from "@/components/dashboard/library/library-home";
import { getAppSession } from "@/lib/app-session";
import { hasAdvancedSogpInterest } from "@/lib/db/queries/advanced-sogp-interest";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Library" };

export default async function DashboardLibraryPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/library");
  const advancedInterest = await hasAdvancedSogpInterest(session.user.id).catch(() => false);
  return <LibraryHome advancedInterest={advancedInterest} />;
}
