import { redirect } from "next/navigation";
import { getAppSession } from "@/lib/app-session";
import { ProfileSettings } from "@/components/dashboard/profile-settings";
import { getDashboardViewer } from "@/lib/dashboard/viewer";

// Reads the session on every request (Cache Components).
export const instant = false;
export default async function ProfilePage() {
  const session = await getAppSession(); if (!session) redirect("/login?returnTo=/dashboard/profile");
  const viewer = await getDashboardViewer();
  return <ProfileSettings initialName={session.user.name} initialImage={session.user.image ?? null} canReplayTour={Boolean(viewer?.capabilities.sogpEnrolled)} />;
}
