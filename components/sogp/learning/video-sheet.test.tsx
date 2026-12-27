// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";

const setListened = vi.hoisted(() => vi.fn());
vi.mock("@/app/_actions/sogp-learning-actions", () => ({ chooseSogpPathAction: vi.fn(), editSogpPlanAction: vi.fn(), savePodcastChoiceAction: vi.fn(), saveVideoChoiceAction: vi.fn(), setSogpListenedAction: setListened }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));
vi.mock("./series-player", () => ({ SeriesPlayer: ({ title }: { title: string }) => <div>Player: {title}</div> }));
vi.mock("@/components/sogp/ask-after-teaching", () => ({ useAskAfterTeaching: () => ({ prompt: vi.fn(), open: vi.fn(), ui: null }) }));

import type { LearningViewData } from "@/lib/sogp/learning-view";
import { VIDEO_SERIES, videoPlan } from "@/lib/sogp/video-series";
import { LearningWritesProvider } from "./learning-writes";
import { VideoSheet } from "./video-sheet";
import { WatchPage } from "./watch-page";

const second = VIDEO_SERIES[1]!, foundations = VIDEO_SERIES[0]!;
const view = (state: LearningViewData["state"]): LearningViewData => ({ state, episodes: [], canWrite: true, writeBlockReason: null, traditional: { completed: 0, total: 0, nextTitle: null, resumeHref: "#", levels: [] } });
const onVideo: LearningViewData["state"] = { path: "video", revision: 4, plan: videoPlan(["foundations"], 1, new Set()), progress: { listenedEpisodeGuids: [], playbackPositions: [] } };
function open(state: LearningViewData["state"]) {
  const saveVideo = vi.fn().mockResolvedValue({ ok: false, error: "Not saved" });
  render(<QueryClientProvider client={new QueryClient()}><LearningWritesProvider value={{ choosePath: vi.fn(), editPlan: vi.fn(), savePodcast: vi.fn(), saveVideo, href: path => path }}><VideoSheet data={view(state)} onClose={() => undefined} /></LearningWritesProvider></QueryClientProvider>);
  return saveVideo;
}
const watch = (state: LearningViewData["state"], video?: string) => render(<QueryClientProvider client={new QueryClient()}><WatchPage data={view(state)} requestedVideo={video} /></QueryClientProvider>);
const click = (name: string | RegExp, role = "button") => fireEvent.click(screen.getByRole(role, { name }));
afterEach(() => { cleanup(); setListened.mockReset(); });

test("someone new starts on Discipleship foundations with one tap", async () => {
  const save = open(null);
  click("Start watching");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ expectedRevision: 0, pace: 1, series: ["foundations"] }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Not saved");
});

test("changing series keeps the order tapped, and saving waits for a change", async () => {
  const save = open(onVideo);
  expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
  click("Remove Discipleship foundations"); click(`Add ${second.title}`); click("Add Discipleship foundations"); click("2 videos", "radio");
  click("Save");
  await waitFor(() => expect(save).toHaveBeenCalledWith({ expectedRevision: 4, pace: 2, series: [second.id, "foundations"] }));
});

test("Mark watched shows at once, and is put back with a message if it doesn't save", async () => {
  let answer: (value: unknown) => void = () => undefined;
  setListened.mockReturnValue(new Promise(resolve => { answer = resolve; }));
  watch(onVideo);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(foundations.videos[0]!.title);
  click("Mark watched");
  expect(screen.getByRole("button", { name: "Watched" })).toHaveAttribute("aria-pressed", "true");
  expect(setListened).toHaveBeenCalledWith({ episodeGuid: foundations.videos[0]!.guid, listened: true, expectedRevision: 4 });
  answer({ ok: false, error: "Not saved" });
  expect(await screen.findByRole("alert")).toHaveTextContent("Not saved");
  expect(screen.getByRole("button", { name: "Mark watched" })).toHaveAttribute("aria-pressed", "false");
});

test("a video that isn't in the plan plays without a tick, and an empty page offers the choice", () => {
  watch(onVideo, second.videos[0]!.guid);
  expect(screen.queryByRole("button", { name: "Mark watched" })).toBeNull();
  cleanup();
  watch(null);
  expect(screen.getByRole("link", { name: "Choose your series" })).toHaveAttribute("href", "/dashboard/sogp/path?open=video");
});
