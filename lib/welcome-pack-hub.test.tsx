import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test, vi } from "vitest";

// OrientationSurveyGate calls useRouter, which needs a mounted app router.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

import {
  WelcomePackGiftsPage,
  WelcomePackHubPage,
  WelcomePackJoinPage,
  WelcomePackOrientationPage,
} from "../components/dashboard/welcome-pack-pages";
import { getWelcomePackHubCards } from "./welcome-pack-hub";

describe("Welcome Pack hub", () => {
  test("routes the three hub cards to dedicated subpages", () => {
    expect(getWelcomePackHubCards("/dashboard/welcomepack")).toEqual([
      expect.objectContaining({
        title: "Orientation",
        href: "/dashboard/welcomepack/orientation",
      }),
      expect.objectContaining({
        title: "Gifts",
        href: "/dashboard/welcomepack/gifts",
      }),
      expect.objectContaining({
        title: "Get the app",
        href: "/dashboard/welcomepack/setup",
      }),
    ]);
  });

  test("supports sign-in-free preview destinations without changing card content", () => {
    expect(
      getWelcomePackHubCards("/preview/dashboard/welcomepack").map(
        ({ href }) => href,
      ),
    ).toEqual([
      "/preview/dashboard/welcomepack/orientation",
      "/preview/dashboard/welcomepack/gifts",
      "/preview/dashboard/welcomepack/setup",
    ]);
  });

  test("renders the hub as three focused destinations", () => {
    const html = renderToStaticMarkup(<WelcomePackHubPage />);
    expect(html).toContain("Your Welcome Pack");
    expect(html).not.toContain("Welcome message");
    expect(html).toContain("Orientation");
    expect(html).toContain("Gifts");
    expect(html).toContain("Get the app");
    expect(html).toContain("text-[24px]");
    expect(html).not.toContain("site-pathway-title");
    expect(html).not.toContain("font-bold");
    expect(html).not.toContain("Join the orientation group");
    for (const { href } of getWelcomePackHubCards("/dashboard/welcomepack")) {
      expect(html).toContain(`href="${href}"`);
    }
    expect(html).not.toContain(">Done<");
  });

  test("marks the setup card once the learner has recorded the app as installed", () => {
    const html = renderToStaticMarkup(<WelcomePackHubPage setupComplete />);
    expect(html).toContain("Done");
    expect(html).not.toContain("font-bold");
  });

  test("renders the hub preview inside the shared navigation and footer", () => {
    const source = readFileSync(
      join(
        process.cwd(),
        "app",
        "preview",
        "dashboard",
        "welcomepack",
        "layout.tsx",
      ),
      "utf8",
    );
    expect(source).toContain("AppShell");
    expect(source).toContain("<AppShell>{children}</AppShell>");
  });
});

describe("focused Welcome Pack pages", () => {
  test("asks the questions with no video or Telegram step", () => {
    const html = renderToStaticMarkup(
      <WelcomePackJoinPage surveyCompleted={false} />,
    );
    expect(html).toContain("Your journey of purpose starts here");
    expect(html).toContain("<form");
    expect(html).toContain("Continue");
    expect(html).not.toMatch(/<video|telegram|t\.me|orientation group/i);
  });

  test("keeps orientation and gifts on their own pages", () => {
    const orientationHtml = renderToStaticMarkup(
      <WelcomePackOrientationPage
        videoSrc="/site/sogp/sogp-welcome-WaXgk9zqi78.mp4"
      />,
    );
    const giftsHtml = renderToStaticMarkup(
      <WelcomePackGiftsPage extraGiftsUnlocked={false} />,
    );
    expect(orientationHtml).toContain("Orientation video");
    expect(orientationHtml).toContain("sogp-welcome-WaXgk9zqi78.mp4");
    expect(orientationHtml).not.toContain("site-hero-eyebrow");
    expect(giftsHtml).not.toContain("site-hero-eyebrow");
    // The shell breadcrumb names the Welcome Pack; the page has no eyebrow.
    expect(orientationHtml).not.toContain("uppercase");
    expect(giftsHtml).toContain("Welcome to Purpose (ebook)");
    expect(giftsHtml).toContain("Welcome to Purpose (Audiobook)");
  });
});
