import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

import {
  privacyPageHero,
  privacyPageSections,
} from "./privacy-page-content";

describe("privacy page", () => {
  test("creates a dedicated static route for /privacy", () => {
    const source = readFileSync(
      join(process.cwd(), "app", "(site)", "privacy", "page.tsx"),
      "utf8",
    );

    expect(source).toContain("PrivacyPageView");
  });

  test("reuses the shared nav and footer components", () => {
    const source = readFileSync(
      join(process.cwd(), "components", "home", "privacy-page-view.tsx"),
      "utf8",
    );

    expect(source).toContain('from "./homepage-nav"');
    expect(source).toContain('from "./homepage-footer"');
    expect(source).toContain("<HomepageNav />");
    expect(source).toContain("<HomepageFooter />");
  });

  test("includes the Google Limited Use disclosure", () => {
    const text = privacyPageSections
      .flatMap((section) => [...section.paragraphs, ...(section.bullets ?? [])])
      .join(" ");

    expect(text).toContain(
      "FCC Automation's use and transfer to any other app of information received from Google APIs will adhere to the Google API Services User Data Policy, including the Limited Use requirements.",
    );
    expect(text).toContain("fccibadan@gmail.com");
  });

  test("sets an effective date and footer link for the policy", () => {
    const footer = readFileSync(
      join(process.cwd(), "components", "home", "homepage-footer.tsx"),
      "utf8",
    );

    expect(privacyPageHero.effectiveDate).toBe("28 December 2026");
    expect(footer).toContain('href="/privacy"');
    expect(footer).toContain("Privacy policy");
  });
});
