// @vitest-environment happy-dom
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SAMPLE_HUB } from "@/app/preview/dashboard-v3/learning-slim/sample";
import { LessonAudioControls } from "@/components/media/lesson-audio-controls";
import type { LearningHubData } from "@/lib/dashboard/learning-hub";

import { LearningHub } from "./learning-hub";

const { saveHeard, refresh } = vi.hoisted(() => ({ saveHeard: vi.fn(), refresh: vi.fn() }));
vi.mock("@/components/dashboard/v3/save-heard", () => ({ saveHeard }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
vi.mock("@/components/sogp/share-learning-progress-dialog", () => ({ ShareLearningProgressDialog: () => null }));

const href = "/dashboard/sogp/course/day/9";
const hub: LearningHubData = { ...SAMPLE_HUB, today: { ...SAMPLE_HUB.today!, listens: [{ title: "Bibliology", line: "Press play to start", href, listened: false, mark: { kind: "day", dayNumber: 9 } }] } };
const show = (data = hub) => render(<LearningHub hub={data} followUp={null} name="Sam" askRoute={{ kind: "ask-pleros" }} />);

beforeEach(() => { saveHeard.mockReset(); refresh.mockReset(); });
afterEach(cleanup);

describe("Learning", () => {
  it("welcomes them and numbers today's steps from one, with nothing still to come on show", () => {
    show();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Welcome, SamHere’s today’s teaching for you");
    const steps = within(screen.getByRole("list", { name: "Today" })).getAllByRole("listitem");
    expect(steps.map(step => step.textContent?.slice(0, 9))).toEqual(["1Bibliolo", "2Assessme", "3Written "]);
    expect(screen.getByRole("button", { name: /Level 2/ })).toHaveAttribute("aria-expanded", "false");
  });
  it("starts the teaching from its play button, and opens the assessment on its own tab", () => {
    show({ ...hub, today: { ...hub.today!, assessment: { done: false, href: `${href}?tab=quiz` } } });
    expect(screen.getByRole("link", { name: "Listen to Bibliology" })).toHaveAttribute("href", `${href}?play=1`);
    expect(screen.getByRole("link", { name: "Assessment" })).toHaveAttribute("href", `${href}?tab=quiz`);
  });
  it("ticks a teaching at once, and puts it back with a message when the save fails", async () => {
    let settle!: (value: { error: string | null; revision: number }) => void;
    saveHeard.mockReturnValue(new Promise(resolve => { settle = resolve; }));
    show();
    screen.getByRole("button", { name: "Mark this teaching as listened" }).click();
    expect(await screen.findByRole("button", { name: "Listened to this teaching" })).toBeInTheDocument();
    expect(screen.getByText("1 of 3 done")).toBeInTheDocument();
    await waitFor(() => expect(saveHeard).toHaveBeenCalledWith({ kind: "day", dayNumber: 9 }, true, 0));
    settle({ error: "Couldn’t save that.", revision: 0 });
    expect(await screen.findByRole("alert")).toHaveTextContent("Couldn’t save that.");
    expect(screen.getByRole("button", { name: "Mark this teaching as listened" })).toBeInTheDocument();
  });
  it("lets them tick a teaching they've only part heard", async () => {
    saveHeard.mockResolvedValue({ error: null, revision: 0 });
    show({ ...hub, today: { ...hub.today!, listens: [{ ...hub.today!.listens[0]!, position: { seconds: 1020, duration: 2880 } }] } });
    expect(screen.getByText("31 min left")).toBeInTheDocument();
    screen.getByRole("button", { name: "Mark this teaching as listened" }).click();
    expect(await screen.findByRole("button", { name: "Listened to this teaching" })).toBeInTheDocument();
    expect(screen.queryByText("31 min left")).toBeNull();
    await waitFor(() => expect(saveHeard).toHaveBeenCalledWith({ kind: "day", dayNumber: 9 }, true, 0));
  });
  it("offers one thing to do before a path is chosen", () => {
    show({ ...hub, path: null, state: "start", today: null, folds: [], prompt: { title: "Choose your SOGP path", line: "", href: "/dashboard/sogp/path" } });
    expect(within(screen.getByRole("list", { name: "Today" })).getAllByRole("listitem")).toHaveLength(1);
    expect(screen.queryByRole("link", { name: "Change path" })).toBeNull();
  });
});

describe("the player", () => {
  it("starts itself only when asked, and stays quiet when the browser blocks it", async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new DOMException("blocked", "NotAllowedError"));
    render(<LessonAudioControls src="a.mp3" />);
    expect(play).not.toHaveBeenCalled();
    cleanup();
    render(<LessonAudioControls src="a.mp3" autoPlay />);
    expect(play).toHaveBeenCalledOnce();
    await Promise.resolve();
    expect(screen.queryByRole("alert")).toBeNull();
    play.mockRestore();
  });
});
