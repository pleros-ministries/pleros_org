import { markAppInstalledAction } from "@/app/_actions/app-install-actions";
import { WelcomePackSetupPage } from "@/components/dashboard/welcome-pack-pages";
import { SetupSteps } from "@/components/dashboard/welcome-pack-setup/setup-steps";
import { getAppInstalledAt } from "@/lib/db/queries/app-install";
import { getSogpDashboardAccess } from "@/lib/db/queries/sogp-journey";
import { requireWelcomePackAccess } from "@/lib/welcome-pack-dashboard-access";

// Reads the session or params on every request (Cache Components).
export const instant = false;

// Kept outside the component: reading the clock is not a pure render step.
function cohortHasStarted(startsAt: Date | null) {
  return !startsAt || startsAt.getTime() <= Date.now();
}

export default async function DashboardWelcomePackSetupPage() {
  const { userId } = await requireWelcomePackAccess();
  const [appInstalledAt, access] = await Promise.all([
    // New learners are sent here straight after the welcome survey, so this
    // page must open even if the install record cannot be read.
    getAppInstalledAt(userId).catch((error) => {
      console.error("App install record could not be read:", error);
      return null;
    }),
    getSogpDashboardAccess(userId),
  ]);

  // Where the learner goes next: preparation until their cohort starts, the
  // SOGP dashboard after that, and the main dashboard if they are not enrolled.
  const continueTo = !access.isSogpEnrolled
    ? { href: "/dashboard", label: "Back to your dashboard" }
    : cohortHasStarted(access.startsAt)
      ? { href: "/dashboard/sogp", label: "Open your SOGP dashboard" }
      : { href: "/dashboard/pre-sogp", label: "Continue to Pre-SOGP" };

  return (
    <WelcomePackSetupPage>
      <SetupSteps
        appInstalled={appInstalledAt !== null}
        continueHref={continueTo.href}
        continueLabel={continueTo.label}
        markAppInstalled={markAppInstalledAction}
      />
    </WelcomePackSetupPage>
  );
}
