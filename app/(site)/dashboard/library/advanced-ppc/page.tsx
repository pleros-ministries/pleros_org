import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { LibraryAdvanced } from "@/components/dashboard/library/library-advanced";
import { getAppSession } from "@/lib/app-session";
import { hasAdvancedSogpInterest } from "@/lib/db/queries/advanced-sogp-interest";

// Reads the session on every request (Cache Components).
export const instant = false;

export const metadata: Metadata = { title: "Advanced PPC" };

/** Advanced PPC, opened from its card in Library (Pastor, 12 December 2026). */
export default async function LibraryAdvancedPage() {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/library/advanced-ppc");
  const registered = await hasAdvancedSogpInterest(session.user.id).catch(() => false);
  return <LibraryAdvanced registered={registered} />;
}
