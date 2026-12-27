// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { describe, expect, test, vi } from "vitest";

import { ReasonSheet, reasonForDay } from "./answer-sheets";

describe("reasonForDay", () => {
  test("the no-meeting preset says that day when looking back", () => {
    expect(reasonForDay("There was no meeting today", "this day")).toBe("There was no meeting that day");
    expect(reasonForDay("There was no meeting today", "today")).toBe("There was no meeting today");
  });

  test("a reason in someone's own words is left as written", () => {
    expect(reasonForDay("Travel reasons", "this day")).toBe("Travel reasons");
    expect(reasonForDay("No meeting held today in our branch", "this day")).toBe("No meeting held today in our branch");
  });
});

describe("ReasonSheet", () => {
  test("asks about today by default", () => {
    render(<ReasonSheet part="meetings" onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Why no meeting today?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "There was no meeting today" })).toBeInTheDocument();
  });

  test("asks about an earlier day in that day's words", () => {
    render(<ReasonSheet part="meetings" dayWord="this day" onSave={vi.fn()} onClose={vi.fn()} />);
    expect(screen.getByText("Why no meeting this day?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "There was no meeting that day" })).toBeInTheDocument();
    expect(screen.getByPlaceholderText("In a few words, why no meeting this day?")).toBeInTheDocument();
  });
});

describe("No reasons (27 December 2026)", () => {
  test.each([
    ["evangelism", ["Not my outreach day", "Failed to engage in evangelism"]],
    ["discipleship", ["Failed to engage in discipleship"]],
    ["meetings", ["There was no meeting today", "I couldn’t attend", "Failed to engage in meetings"]],
    ["online", ["Failed to engage in online ministry"]],
  ] as const)("%s offers Failed to engage, and never health or travel", (part, reasons) => {
    render(<ReasonSheet part={part} onSave={vi.fn()} onClose={vi.fn()} />);
    const chips = screen.getAllByRole("button").filter(button => button.hasAttribute("aria-pressed")).map(button => button.textContent);
    expect(chips).toEqual(reasons);
  });
});
