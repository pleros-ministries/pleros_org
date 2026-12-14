// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, test, vi } from "vitest";

const getAdminReviewData = vi.hoisted(() => vi.fn());
vi.mock("@/app/admin/_actions/read-actions", () => ({ getAdminReviewData }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import { AdminReviewPageClient } from "./admin-review-page-client";

const row = (id: number, lessonId: number) => ({
  id, userId: `u${id}`, lessonId, content: "My answer", status: "pending_review", reviewerNote: null, assignedToId: null,
  submittedAt: "2026-12-10T12:00:00.000Z", reviewedAt: null, studentName: `Student ${id}`, studentEmail: `s${id}@example.com`,
  lessonTitle: `Lesson ${lessonId}`, lessonNumber: lessonId, levelId: 1,
});

describe("AdminReviewPageClient", () => {
  test("gives each submission its lesson's prompt and marking guide, sent once per lesson", async () => {
    getAdminReviewData.mockResolvedValue({
      lessons: { 5: { responsePrompt: "<p>Write about commitment</p>", responseMarkingGuide: "<p>Look for three points</p>" } },
      submissions: [row(1, 5), row(2, 5)],
      currentStaffId: "staff", currentStaffRole: "admin", staffOptions: [],
    });
    render(<QueryClientProvider client={new QueryClient()}><AdminReviewPageClient /></QueryClientProvider>);
    expect(await screen.findByText("2 total submissions")).toBeInTheDocument();
    expect(screen.getByText("Write about commitment")).toBeInTheDocument();
    expect(screen.getByText("Look for three points")).toBeInTheDocument();
  });
});
