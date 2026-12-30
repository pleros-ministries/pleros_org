// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";

const save = vi.hoisted(() => vi.fn());
vi.mock("@/app/(site)/dashboard/community/_actions/report-card-actions", () => ({ saveReportCardViewAction: save }));

import { HomeReportCard } from "./home-report-card";

const CARD = { from: "2026-12-21", to: "2026-12-27", reported: 6, count: 7, days: [true, true, true, false, true, true, true], popup: true };
beforeEach(() => save.mockReset().mockResolvedValue(undefined));

test("pops up once; closed, it waits as a row", async () => {
  render(<HomeReportCard card={CARD} />);
  expect(screen.getByRole("dialog", { name: "Your week is in" })).toHaveTextContent("6 of 7 days reported");
  expect(screen.getByRole("img", { name: "Not reported: Thursday" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "See your report card" })).toHaveAttribute("href", "/dashboard/community/report/history/2026-12-21_2026-12-27");
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  await vi.waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(save).toHaveBeenCalledWith("2026-12-21", false);
  expect(screen.getByRole("link", { name: /Your report card is ready/ })).toBeInTheDocument();
});

test("already closed, only the row shows", () => {
  render(<HomeReportCard card={{ ...CARD, popup: false }} />);
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});
