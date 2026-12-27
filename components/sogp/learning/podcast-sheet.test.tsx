// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

vi.mock("@/app/_actions/sogp-learning-actions", () => ({ chooseSogpPathAction: vi.fn(), editSogpPlanAction: vi.fn(), savePodcastChoiceAction: vi.fn(), saveVideoChoiceAction: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

import type { LearningViewData } from "@/lib/sogp/learning-view";
import { LearningWritesProvider } from "./learning-writes";
import { PodcastSheet } from "./podcast-sheet";

const parts = (series: string, count: number) => Array.from({ length: count }, (_, index) => ({ guid: `${series}-${index + 1}`, title: `${series} (Part ${index + 1})`, duration: "00:15:00", audioUrl: "" }));
const episodes = [...parts("Hope", 2), ...parts("Mind", 3)];
const view = (state: LearningViewData["state"]): LearningViewData => ({ state, episodes, canWrite: true, writeBlockReason: null, traditional: { completed: 0, total: 0, nextTitle: null, resumeHref: "#", levels: [] } });
const onMind: LearningViewData["state"] = { path: "podcast_one", revision: 4, followsNewSince: null, plan: { episodesPerDay: 1, episodeGuids: ["Mind-1", "Mind-2", "Mind-3"], historyEpisodeGuids: [] }, progress: { listenedEpisodeGuids: ["Mind-1"], playbackPositions: [] } };
function open(state: LearningViewData["state"]) {
  const savePodcast = vi.fn().mockResolvedValue({ ok: false, error: "Not saved" });
  render(<QueryClientProvider client={new QueryClient()}><LearningWritesProvider value={{ choosePath: vi.fn(), editPlan: vi.fn(), savePodcast, saveVideo: vi.fn(), href: path => path }}><PodcastSheet data={view(state)} onClose={() => undefined} /></LearningWritesProvider></QueryClientProvider>);
  return savePodcast;
}
const click = (name: string | RegExp, role = "button") => fireEvent.click(screen.getByRole(role, { name }));
afterEach(cleanup);

test("someone new follows new episodes with one tap", async () => {
  const save = open(null);
  click("Start listening");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ expectedRevision: 0, followNew: true, pace: 1, episodeGuids: null }));
});

test("someone on a series can change it; saving waits for a change", async () => {
  const save = open(onMind);
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  click(/^Mind/);
  click("Remove Mind");
  expect(screen.getByRole("button", { name: "Done" })).toBeDisabled();
  click("Add Hope");
  click("Done");
  click("Save");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ expectedRevision: 4, followNew: false, pace: 1, episodeGuids: ["Hope-1", "Hope-2"] }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Not saved");
});

test("adding new episodes or changing the pace keeps the saved episodes as they are", async () => {
  const save = open(onMind);
  click(/New episodes/, "checkbox");
  click("2 episodes", "radio");
  click("Save");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ expectedRevision: 4, followNew: true, pace: 2, episodeGuids: undefined }));
});

test("a page older than Pleros now is asks for a reload instead of blaming the connection", async () => {
  const save = open(null);
  save.mockRejectedValue(Object.assign(new Error("Server Action was not found"), { name: "UnrecognizedActionError" }));
  click("Start listening");
  expect(await screen.findByRole("alert")).toHaveTextContent("Pleros was updated while this page was open");
  expect(screen.getByRole("button", { name: "Reload" })).toBeInTheDocument();
});

test("a dropped connection still says so, and can be tried again", async () => {
  open(null).mockRejectedValue(new TypeError("Failed to fetch"));
  click("Start listening");
  expect(await screen.findByRole("alert")).toHaveTextContent("Check your connection");
  // The message can show a moment before the button stops saying "Saving…".
  expect(await screen.findByRole("button", { name: "Start listening" })).toBeEnabled();
});

test("a finished series can be heard again, whole or one part at a time", async () => {
  const save = open({ ...onMind!, plan: null, followsNewSince: "2026-12-01", progress: { listenedEpisodeGuids: ["Hope-1", "Hope-2", "Mind-1"], playbackPositions: [] } });
  fireEvent.click(screen.getByRole("checkbox", { name: /Past episodes/ }));
  fireEvent.click(screen.getByRole("button", { name: /Change/ }));
  expect(screen.getByText("2 episodes · all heard")).toBeInTheDocument();
  click("Hear Hope again");
  expect(screen.getByText("2 episodes · to hear again")).toBeInTheDocument();
  // Part-way through, the circle adds what's left; a heard part can still be added by hand.
  click("Add Mind");
  fireEvent.click(screen.getByRole("button", { name: /Part 1 ?Heard/, hidden: true }));
  click("Done");
  click("Save");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ expectedRevision: 4, followNew: true, pace: 1, episodeGuids: ["Hope-1", "Hope-2", "Mind-1", "Mind-2", "Mind-3"], hearAgain: ["Hope-1", "Hope-2", "Mind-1"] }));
});
