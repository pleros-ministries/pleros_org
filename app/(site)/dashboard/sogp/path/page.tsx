import { redirect } from "next/navigation";
import { getAppSession } from "@/lib/app-session";
import { getOwnLearningView } from "@/lib/db/queries/sogp-learning-view";
import { LearningBoundary } from "@/components/sogp/learning/learning-boundary";

// Reads the session on every request (Cache Components).
export const instant = false;
export default async function LearningPathPage({ searchParams }: { searchParams: Promise<{ open?: string }> }) {
  const session = await getAppSession();
  if (!session) redirect("/login?returnTo=/dashboard/sogp/path");
  const data = await getOwnLearningView(session.user.id);
  if (!data) redirect("/sogp/enrol");
  const { open } = await searchParams;
  return <LearningBoundary mode="path" initialData={data} openSheet={open === "podcast" || open === "video" ? open : null} />;
}
