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

describe("No reasons (Pastor, 14 December 2026)", () => {
  const chips = () => screen.getAllByRole("button").map(button => button.textContent).filter(text => text && !/Save|Close|Change to Yes/.test(text));

  test("discipleship offers Failed to engage first, then health and travel", () => {
    render(<ReasonSheet part="discipleship" onSave={vi.fn()} onClose={vi.fn()} />);
    expect(chips().slice(0, 3)).toEqual(["Failed to engage in discipleship", "Health reasons", "Travel reasons"]);
  });

  test("evangelism offers Not my outreach day first", () => {
    render(<ReasonSheet part="evangelism" onSave={vi.fn()} onClose={vi.fn()} />);
    expect(chips().slice(0, 3)).toEqual(["Not my outreach day", "Health reasons", "Travel reasons"]);
  });
});
