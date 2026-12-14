import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

test("keeps the enrolment page focused with a compact summary list", () => {
  const pageSource = readFileSync(
    join(process.cwd(), "components", "sogp", "sogp-enrollment-page.tsx"),
    "utf8",
  );
  // The form is split across its file and the folder of parts beside it.
  const formDir = join(process.cwd(), "components", "sogp", "sogp-enrollment-form");
  const formSource = [
    join(process.cwd(), "components", "sogp", "sogp-enrollment-form.tsx"),
    ...readdirSync(formDir)
      .filter((file) => /\.tsx?$/.test(file))
      .map((file) => join(formDir, file)),
  ]
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  const enrollmentSource = readFileSync(
    join(process.cwd(), "lib", "sogp", "enrollment.ts"),
    "utf8",
  );

  expect(pageSource).not.toContain("20 tracks");
  expect(pageSource).not.toContain("Telegram community");
  expect(pageSource).not.toContain("HomepageNav");
  expect(pageSource).not.toContain("School of God&apos;s Purpose</p>");
  expect(pageSource).not.toContain("border-b border-[var(--color-line)] bg-[var(--color-brand-sky)]");
  // The summary reads as a tight icon list rather than a tall square grid.
  expect(pageSource).not.toContain("aspect-square");
  expect(pageSource).not.toContain("grid-cols-2");
  expect(pageSource).toContain("<ul className=\"grid gap-3\">");
  expect(pageSource).toContain("[font-size:0.875rem] font-medium leading-tight");
  expect(pageSource).toContain("text-[clamp(2.1rem,8vw,2.35rem)]");
  expect(pageSource).toContain("[font-size:0.875rem] leading-[1.55]");
  expect(pageSource).toContain('label: "Choose your path"');
  expect(pageSource).not.toContain('Weekly reviews');
  expect(pageSource).not.toContain("One required review every Sunday");
  expect(formSource).toContain('label="First name"');
  expect(formSource).toContain("[font-size:0.8125rem] font-medium");
  expect(formSource).toContain("[font-size:0.875rem] text-white");
  expect(formSource).toContain("mt-3 min-h-12");
  expect(formSource).toContain('"Continue setup"');
  expect(formSource).toContain('href="/login?returnTo=/dashboard/sogp"');
  expect(formSource).toContain("Already enrolled? Log in");
  expect(formSource).not.toContain('"Continue to email verification"');
  expect(formSource).not.toContain("text-sm font-semibold");
  expect(formSource).not.toContain("markTouched");
  expect(formSource).not.toContain("setTouched");
  expect(formSource).not.toContain("onBlur=");
  expect(formSource).toContain(
    "if (submitAttempted) return clientErrors[field];",
  );
  // Required fields carry the asterisk through FieldLabel; the rendered count is
  // pinned in components/sogp/sogp-enrollment-form.test.tsx.
  expect(formSource).toContain("{required ? <RequiredMark /> : null}");
  expect(formSource).toContain("<label htmlFor={id} className={LABEL_CLASS}>");
  expect(formSource).toContain('aria-hidden="true"');
  expect(formSource).toContain(
    "aria-invalid:border-[var(--destructive)]",
  );
  expect(formSource).toContain('label="Surname/Last name"');
  expect(formSource).toContain('"State/Province/Region of residence"');
  expect(formSource).toContain('label="How did you hear about us?"');
  expect(formSource).toContain('id="referralSourceOther"');
  // Every picker is the one native <select> part.
  expect(formSource).toMatch(/<select\s+id=\{id\}/);
  expect(formSource).toContain('fetch("/api/sogp/enrol/start"');
  expect(pageSource).toContain('href="/login?returnTo=/dashboard/sogp"');
  expect(pageSource).toContain("Already enrolled? Log in");
  expect(formSource).not.toContain("What do you want to get out of SOGP?");
  expect(formSource).toContain('id="birthYear"');
  expect(formSource.match(/appearance-none/g)?.length ?? 0).toBeGreaterThanOrEqual(1);
  expect(formSource.match(/right-4/g)?.length ?? 0).toBeGreaterThanOrEqual(1);
  expect(formSource).not.toContain('type="checkbox"');
  // Both pickers are native <select>s so they still open on older mobile
  // browsers, where a JS-rendered popup can fail to appear at all.
  expect(formSource).toContain('id="referralSource"');
  expect(formSource).not.toContain("@base-ui/react/select");
  expect(formSource).not.toContain("sogp-referral-popup");
  expect(formSource.match(/type="radio"/g)?.length).toBe(1);
  expect(formSource).toContain('name="whatsappConsent"');
  expect(formSource).toContain('id: "whatsappConsentYes"');
  expect(formSource).toContain(
    "Would you like to receive SOGP updates via WhatsApp?",
  );
  expect(formSource).toContain('className="grid gap-3"');
  expect(enrollmentSource.indexOf('label: "Facebook"')).toBeLessThan(
    enrollmentSource.indexOf('label: "Friend or family member"'),
  );
});
