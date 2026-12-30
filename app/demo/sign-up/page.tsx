import { HomepageFooter } from "@/components/home/homepage-footer";
import { HomepageView } from "@/components/home/homepage-view";
import { PublicSitePageShell } from "@/components/home/public-site-page-shell";
import styles from "@/components/dashboard/v3/dashboard.module.css";
import { dashboardFont, dashboardHeadingFont } from "@/components/dashboard/v3/font";
import { WelcomePackJoinPage, WelcomePackSetupPage } from "@/components/dashboard/welcome-pack-pages";
import { SetupSteps } from "@/components/dashboard/welcome-pack-setup/setup-steps";
import { SogpEnrollmentPage } from "@/components/sogp/sogp-enrollment-page";
import { SogpSetupForm } from "@/components/sogp/sogp-setup-form";
import { maskEmail } from "@/lib/sogp/auth-flow";

import { SAMPLE_EMAIL, stepOf, type SignupStep } from "./steps";
import { SignupWalkthrough } from "./walkthrough";

export const metadata = { title: "Sign-up demo", robots: { index: false, follow: false } };

// Reads searchParams on every request (Cache Components).
export const instant = false;

/**
 * /demo/sign-up (user, 30 December 2026): the whole of signing up on the real
 * screens, filled in with a sample person, for the Pastor to walk through
 * without typing. It ends in /demo, the tour of choosing a path. Nothing saves.
 */
export default async function SignupDemoPage({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const step = stepOf((await searchParams).step);
  const dashboard = step === "questions" || step === "app";
  return <div data-dashboard-v3={dashboard || undefined} className={dashboard
    ? `${dashboardFont.className} ${dashboardFont.variable} ${dashboardHeadingFont.variable} ${styles.root} min-h-dvh bg-[var(--color-community-canvas,#fbfaf7)] [&_h1]:text-[21px] [&_h1]:leading-[28px] [&_h1]:font-medium`
    : "site-font-theme"}>
    <SignupWalkthrough step={step} dashboard={dashboard}><Screen step={step} /></SignupWalkthrough>
  </div>;
}

function Screen({ step }: { step: SignupStep }) {
  if (step === "website") return <HomepageView />;
  if (step === "details") return <SogpEnrollmentPage defaultCountryCode="NG" />;
  if (step === "questions") return <WelcomePackJoinPage surveyCompleted={false} embedded />;
  if (step === "app") return <WelcomePackSetupPage><SetupSteps appInstalled={false} continueHref="/dashboard/sogp" continueLabel="Open your SOGP dashboard" preview /></WelcomePackSetupPage>;
  return <PublicSitePageShell>
    <main className="site-font-theme min-h-[75vh] bg-[var(--color-surface-muted)] py-10 md:py-16">
      <section className="site-shell-page sogp-shell-page grid place-items-center">
        <div className="w-full max-w-[32rem] rounded-[var(--radius-md)] border border-[var(--color-line)] bg-white p-6 shadow-[var(--shadow-sm)] sm:p-8">
          <SogpSetupForm key={step} maskedEmail={maskEmail(SAMPLE_EMAIL)} initialStep={step === "password" ? "password" : "verify"} />
        </div>
      </section>
    </main>
    <HomepageFooter />
  </PublicSitePageShell>;
}
