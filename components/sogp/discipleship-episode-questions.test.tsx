// @vitest-environment happy-dom
import { render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";

vi.mock("@/app/(site)/dashboard/sogp/discipleship/_actions", () => ({}));
vi.mock("./discipleship-check-ins", () => ({ useDiscipleshipAction: () => ({ pending: false, error: null, run: vi.fn() }), formatDiscipleshipDate: () => "23 Dec" }));

import { LeaderEpisodeQuestionList } from "./discipleship-episode-questions";

const question = { id: 1, askerEnrollmentId: 1, askerName: "Tolu Adebayo", episodeGuid: "g", episodeTitle: "The purpose of God", body: "How do I explain this?", reply: null, createdAt: "2026-12-23T08:00:00.000Z" };

test("a group's list says who asked, in full; one person's page doesn't repeat it", () => {
  const { rerender } = render(<LeaderEpisodeQuestionList questions={[question]} preview named />);
  expect(screen.getByText("Tolu Adebayo")).toBeInTheDocument();
  rerender(<LeaderEpisodeQuestionList questions={[question]} preview />);
  expect(screen.queryByText("Tolu Adebayo")).not.toBeInTheDocument();
});
