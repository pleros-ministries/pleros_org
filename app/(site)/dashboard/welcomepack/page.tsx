import { WelcomePackHubPage } from "@/components/dashboard/welcome-pack-pages";
import { getAppInstalledAt } from "@/lib/db/queries/app-install";
import { requireWelcomePackAccess } from "@/lib/welcome-pack-dashboard-access";

// Reads the session or params on every request (Cache Components).
export const instant = false;

export default async function DashboardWelcomePackPage() {
  const { userId } = await requireWelcomePackAccess();

  // The "Done" chip is a nicety: if the install record cannot be read, show
  // the hub without it rather than failing the whole page. Setup is the install
  // step alone since reminders left the web app (14 December 2026).
  let setupComplete = false;
  try {
    setupComplete = (await getAppInstalledAt(userId)) !== null;
  } catch (error) {
    console.error("Welcome Pack setup status could not be read:", error);
  }

  return <WelcomePackHubPage setupComplete={setupComplete} />;
}
