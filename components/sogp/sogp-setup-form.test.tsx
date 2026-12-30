// @vitest-environment happy-dom
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";

import { SogpSetupForm } from "./sogp-setup-form";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("on the site, the code and password go to the real routes, then the welcome questions open", async () => {
  const user = userEvent.setup();
  const sent: Array<[string, unknown]> = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string, init: RequestInit) => {
    sent.push([url, JSON.parse(String(init.body))]);
    return Response.json(url.endsWith("/complete") ? { redirectTo: "/dashboard/welcomepack/join" } : {});
  }));
  const assign = vi.spyOn(window.location, "assign").mockImplementation(() => undefined);

  render(<SogpSetupForm maskedEmail="sa•••@example.com" initialStep="verify" />);
  expect(screen.getByLabelText("Verification code")).toHaveValue("");
  await user.type(screen.getByLabelText("Verification code"), "246810");
  await user.click(screen.getByRole("button", { name: "Verify email" }));

  await user.type(await screen.findByLabelText("Password"), "a-test-password");
  await user.type(screen.getByLabelText("Confirm password"), "a-test-password");
  await user.click(screen.getByRole("button", { name: "Create password and continue" }));

  await waitFor(() => expect(assign).toHaveBeenCalledWith("/dashboard/welcomepack/join"));
  expect(sent).toEqual([
    ["/api/sogp/enrol/verify", { otp: "246810" }],
    ["/api/sogp/enrol/complete", { password: "a-test-password", confirmation: "a-test-password" }],
  ]);
});
