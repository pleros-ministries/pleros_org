import { renderToStaticMarkup } from "react-dom/server";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test, vi } from "vitest";

// welcome-pack-pages also exports the join page, whose survey gate calls
// useRouter and so needs a mounted app router.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

import { WelcomePackSetupPage } from "../components/dashboard/welcome-pack-pages";
import { SetupSteps } from "../components/dashboard/welcome-pack-setup/setup-steps";

function source(...parts: string[]) {
  return readFileSync(join(process.cwd(), ...parts), "utf8");
}

describe("Welcome Pack setup page", () => {
  test("is the install step alone: no notifications or reminders", () => {
    const html = renderToStaticMarkup(
      <WelcomePackSetupPage>
        <SetupSteps appInstalled={false} continueHref="/dashboard/pre-sogp" continueLabel="Continue to Pre-SOGP" markAppInstalled={async () => null} />
      </WelcomePackSetupPage>,
    );
    expect(html).toContain("Get the app");
    expect(html).toContain("Install the Pleros app");
    for (const gone of ["Turn on notifications", "Choose your teaching time", "Set your reminders", "reminder"]) {
      expect(html).not.toContain(gone);
    }
    expect(html).not.toContain("font-bold");
  });

  test("never blocks the way forward", () => {
    const html = renderToStaticMarkup(
      <SetupSteps appInstalled={false} continueHref="/dashboard/pre-sogp" continueLabel="Continue to Pre-SOGP" />,
    );
    expect(html).toContain('href="/dashboard/pre-sogp"');
    expect(html).toContain("Continue to Pre-SOGP");
  });

  test("waits for the browser before saying what this device supports", () => {
    const html = renderToStaticMarkup(
      <SetupSteps appInstalled={false} continueHref="/dashboard/sogp" continueLabel="Open your SOGP dashboard" />,
    );
    expect(html).toContain("Checking this device");
    expect(html).not.toContain("Use your browser menu");
  });
});

describe("Welcome Pack setup wiring", () => {
  test("the live route hands the install action to the steps as a prop", () => {
    const route = source("app", "(site)", "dashboard", "welcomepack", "setup", "page.tsx");
    expect(route).toContain("requireWelcomePackAccess");
    expect(route).toContain("getSogpDashboardAccess");
    expect(route).toContain("markAppInstalled={markAppInstalledAction}");
  });

  test("the preview route passes no functions at all", () => {
    const route = source("app", "preview", "dashboard", "welcomepack", "setup", "page.tsx");
    expect(route).toContain("preview");
    expect(route).not.toContain("_actions");
    expect(route).not.toContain("markAppInstalled=");
  });

  test("step components never import the actions or the database themselves", () => {
    const directory = join(process.cwd(), "components", "dashboard", "welcome-pack-setup");
    const files = readdirSync(directory);
    expect(files).toEqual(expect.arrayContaining(["setup-steps.tsx", "install-step.tsx"]));
    for (const file of ["notifications-step.tsx", "reminders-step.tsx", "teaching-time-step.tsx"]) expect(files).not.toContain(file);
    for (const file of files) {
      const contents = readFileSync(join(directory, file), "utf8");
      expect(contents).not.toContain("@/app/_actions");
      expect(contents).not.toContain("@/lib/db");
    }
  });

  test("the action writes through the signed-in learner's own session", () => {
    const actions = source("app", "_actions", "app-install-actions.ts");
    expect(actions.startsWith('"use server";')).toBe(true);
    expect(actions).toContain("getDashboardActionSession");
    expect(actions).toContain("session.user.id");
    expect(actions).toContain('revalidatePath("/dashboard/welcomepack/setup")');
  });
});
