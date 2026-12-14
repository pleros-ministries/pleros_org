"use client";

import Link from "next/link";

import { useInstallPrompt } from "@/lib/pwa/use-install-prompt";

import { InstallStep } from "./install-step";
import { StepCard } from "./step-card";
import { SETUP_PRIMARY_BUTTON } from "./styles";

/**
 * The Welcome Pack's setup: install the app. Notifications and reminders left
 * the web app (user, 14 December 2026); they arrive with the mobile app.
 */
export function SetupSteps({
  appInstalled,
  continueHref,
  continueLabel,
  markAppInstalled,
  preview = false,
}: {
  /** The learner's account already has an install recorded. */
  appInstalled: boolean;
  continueHref: string;
  continueLabel: string;
  /** The server action from the live route; omitted in the preview. */
  markAppInstalled?: () => Promise<unknown>;
  preview?: boolean;
}) {
  const install = useInstallPrompt();
  const installed = install.status === "installed" || appInstalled;

  return (
    <div className="grid gap-6">
      <ol className="grid gap-4">
        <StepCard
          number={1}
          title="Install the Pleros app"
          description="Open Pleros in one tap from your home screen."
          done={installed}
        >
          <InstallStep
            status={install.status}
            installRecorded={appInstalled}
            onInstall={install.promptInstall}
            onMarkInstalled={markAppInstalled}
            preview={preview}
          />
        </StepCard>
      </ol>

      <Link href={continueHref} className={SETUP_PRIMARY_BUTTON}>
        {continueLabel}
      </Link>
    </div>
  );
}
