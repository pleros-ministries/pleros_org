// @vitest-environment happy-dom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Link from "next/link";
import type { ReactNode } from "react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { OrientationSurveyGate } from "@/components/dashboard/orientation-survey-gate";
import { SogpEnrollmentForm } from "@/components/sogp/sogp-enrollment-form";
import { SogpPublicQueryProvider } from "@/components/sogp/sogp-public-query-provider";
import { SogpSetupForm } from "@/components/sogp/sogp-setup-form";

import type { SignupStep } from "./steps";
import { SignupWalkthrough } from "./walkthrough";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, prefetch: vi.fn() }), usePathname: () => "/demo/sign-up", useSearchParams: () => new URLSearchParams() }));

const fetched = vi.fn();
beforeEach(() => { push.mockClear(); fetched.mockClear(); vi.stubGlobal("fetch", fetched); window.scrollTo = vi.fn(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); window.localStorage.clear(); delete document.documentElement.dataset.websiteViewer; });

const show = (step: SignupStep, children: ReactNode) => render(<SignupWalkthrough step={step} dashboard={false}>{children}</SignupWalkthrough>);

test.each<[SignupStep, ReactNode, string, string]>([
  ["details", <SogpPublicQueryProvider key="d"><SogpEnrollmentForm defaultCountryCode="NG" /></SogpPublicQueryProvider>, "Continue setup", "code"],
  ["code", <SogpSetupForm key="c" maskedEmail="sa•••@example.com" initialStep="verify" />, "Verify email", "password"],
  ["password", <SogpSetupForm key="p" maskedEmail="sa•••@example.com" initialStep="password" />, "Create password and continue", "questions"],
  ["questions", <OrientationSurveyGate key="q" initialCompleted={false} />, "Continue", "app"],
])("%s moves on with one tap, sending nothing", async (step, form, button, next) => {
  show(step, form);
  await userEvent.click(screen.getByRole("button", { name: button }));
  await waitFor(() => expect(push).toHaveBeenCalledWith(`/demo/sign-up?step=${next}`));
  expect(fetched).not.toHaveBeenCalled();
});

test("links in sign-up move the demo on, and others stay put", async () => {
  show("website", <><Link href="/sogp/enrol">Create</Link><Link href="/login">Log in</Link></>);
  await userEvent.click(screen.getByRole("link", { name: "Create" }));
  expect(push).toHaveBeenCalledWith("/demo/sign-up?step=details");
  push.mockClear();
  await userEvent.click(screen.getByRole("link", { name: "Log in" }));
  expect(push).not.toHaveBeenCalled();
  expect(screen.getByRole("status")).toHaveTextContent("real site");
});

test("someone who already uses Pleros here sees it as new, then has their own back", () => {
  document.documentElement.dataset.websiteViewer = "member";
  const { unmount } = show("website", null);
  expect(document.documentElement.dataset.websiteViewer).toBeUndefined();
  unmount();
  expect(document.documentElement.dataset.websiteViewer).toBe("member");
});
