// @vitest-environment happy-dom
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { OrientationSurveyGate } from "./orientation-survey-gate";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => push.mockClear());
afterEach(() => vi.unstubAllGlobals());

async function answer() {
  const user = userEvent.setup();
  render(<OrientationSurveyGate initialCompleted={false} />);
  for (const box of screen.getAllByRole("checkbox").slice(0, 3)) await user.click(box);
  await user.type(screen.getByRole("textbox"), "Nil");
  await user.click(screen.getByRole("button", { name: "Continue" }));
}

test("answering the questions goes straight to getting the app", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ ok: true })));
  await answer();
  await waitFor(() => expect(push).toHaveBeenCalledWith("/dashboard/welcomepack/setup"));
});

test("answers that couldn't be saved keep the person on the questions", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Try again." }, { status: 500 })));
  await answer();
  expect(await screen.findByRole("alert")).toHaveTextContent("Try again.");
  expect(push).not.toHaveBeenCalled();
});
