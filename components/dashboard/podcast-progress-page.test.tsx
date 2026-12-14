// @vitest-environment happy-dom
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, test, vi } from "vitest";

import type { RssEpisode } from "@/lib/anchor-rss";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }),
}));

const actions = vi.hoisted(() => ({
  togglePodcastEpisodeProgressAction: vi.fn(),
  markSelectedPodcastEpisodesListenedAction: vi.fn(),
}));
vi.mock("@/app/_actions/podcast-progress-actions", () => actions);
vi.mock("@/app/_actions/prayer-watch-actions", () => ({
  togglePrayerWatchAttendanceAction: vi.fn(),
}));
vi.mock("@/app/_actions/podcast-journey-actions", () => ({
  choosePodcastTrackAction: vi.fn(),
}));

import { PodcastProgressPage } from "./podcast-progress-page";

function episode(guid: string, title: string, isoDate: string, episodeNumber: number | null): RssEpisode {
  return {
    guid,
    title,
    link: `https://example.com/${guid}`,
    audioUrl: `https://example.com/${guid}.mp3`,
    duration: "00:17:08",
    pubDate: "",
    isoDate,
    imageUrl: "",
    description: "",
    episodeNumber,
  };
}

const EPISODES: RssEpisode[] = [
  episode("grace-2", "Living by Grace (Part 2)", "2026-07-13", 12),
  episode("grace-1", "Living by Grace (Part 1)", "2026-07-11", 11),
  episode("faith-1", "Faith Stand - Part 1", "2026-07-10", null),
  episode("faith-2", "Faith Stand - Part 2", "2026-07-09", 9),
];

type Props = Parameters<typeof PodcastProgressPage>[0];

function renderPage(overrides: Partial<Props> = {}) {
  return render(
    <PodcastProgressPage
      episodes={EPISODES}
      listenedEpisodeGuids={["grace-1"]}
      todayKey="2026-07-13"
      calendarStartKey="2026-07-01"
      calendarEndKey="2026-07-31"
      prayerDateKeys={["2026-07-12"]}
      listenerName="Ada Obi"
      leaderboard={null}
      track="latest"
      startedOn="2026-07-01"
      {...overrides}
    />,
  );
}

function normalise(html: string) {
  return html.replace(/(_r_|«r)[0-9a-z]+(_|»)/gi, "_r_ID_").replace(/radix-[^"\s]+/g, "radix-ID");
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/** The series header's fold button (the daily tasks also have a Play button per episode). */
function seriesToggle(name: RegExp) {
  const matches = screen
    .queryAllByRole("button", { name })
    .filter((button) => button.getAttribute("aria-controls")?.startsWith("podcast-series-"));
  if (matches.length !== 1) throw new Error(`Expected one series toggle for ${name}, found ${matches.length}`);
  return matches[0]!;
}

function querySeriesToggle(name: RegExp) {
  return screen
    .queryAllByRole("button", { name })
    .find((button) => button.getAttribute("aria-controls")?.startsWith("podcast-series-"));
}

/** The number chip shows the listened state (`data-done`); the hidden checkbox inside it is reset by the form after a save. */
function chip(scope: HTMLElement, title: string) {
  return within(scope).getByRole("checkbox", { name: `Mark ${title} as listened` }).closest("label")!;
}

function graceGroup() {
  return seriesToggle(/Living by Grace/).closest("section")!;
}

beforeEach(() => {
  actions.togglePodcastEpisodeProgressAction.mockReset();
  actions.markSelectedPodcastEpisodesListenedAction.mockReset();
  actions.togglePodcastEpisodeProgressAction.mockResolvedValue({ error: null });
  actions.markSelectedPodcastEpisodesListenedAction.mockResolvedValue({ error: null });
});

describe("PodcastProgressPage", () => {
  test("matches the latest-releases markup", () => {
    const { container } = renderPage();
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("matches the plan markup in preview", () => {
    const { container } = renderPage({ track: "series:living-by-grace", startedOn: "2026-07-12", previewMode: true });
    expect(normalise(container.innerHTML)).toMatchSnapshot();
  });

  test("greets the listener by first name on the latest releases", () => {
    renderPage();
    expect(screen.getByRole("heading", { level: 1, name: "Podcast" })).toBeInTheDocument();
    expect(screen.getByText("Hi Ada, new episodes Monday to Saturday")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open podcast" })).toHaveAttribute("href", "/podcast");
    expect(screen.queryByRole("link", { name: /Dashboard/ })).not.toBeInTheDocument();
  });

  test("falls back to “there” without a name, and the preview links back", () => {
    renderPage({ listenerName: "  ", previewMode: true });
    expect(screen.getByText("Hi there, new episodes Monday to Saturday")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Dashboard/ })).toHaveAttribute("href", "/preview/dashboard");
  });

  test("opens on today unless a valid earlier day is asked for", () => {
    const { unmount } = renderPage();
    expect(screen.getByRole("heading", { level: 2, name: /^Today, / })).toBeInTheDocument();
    unmount();
    renderPage({ initialDateKey: "2026-07-31" });
    expect(screen.getByRole("heading", { level: 2, name: /^Today, / })).toBeInTheDocument();
  });

  test("groups episodes by series, the first open and the rest folded", async () => {
    renderPage();
    const grace = seriesToggle(/Living by Grace/);
    const faith = seriesToggle(/Faith Stand/);
    expect(grace).toHaveAttribute("aria-expanded", "true");
    expect(grace).toHaveTextContent("1 of 2 listened");
    expect(faith).toHaveAttribute("aria-expanded", "false");
    expect(faith).toHaveTextContent("0 of 2 listened");
    const faithContent = document.getElementById(faith.getAttribute("aria-controls")!)!;
    expect(faithContent).toHaveAttribute("aria-hidden", "true");

    await userEvent.click(faith);
    expect(faith).toHaveAttribute("aria-expanded", "true");
    expect(faithContent).toHaveAttribute("aria-hidden", "false");
    await userEvent.click(grace);
    expect(grace).toHaveAttribute("aria-expanded", "false");
  });

  test("shows the number chip, a play mark without a number, and the meta line", () => {
    renderPage();
    const group = graceGroup();
    expect(within(group).getByText("12")).toBeInTheDocument();
    expect(within(group).getByText("Jul 13, 2026 · 17 min")).toBeInTheDocument();
    expect(within(group).getByRole("link", { name: "Living by Grace (Part 2)" })).toHaveAttribute(
      "href",
      "https://example.com/grace-2",
    );
    expect(within(group).getByRole("link", { name: "Living by Grace (Part 2)" })).toHaveAttribute("target", "_blank");
    expect(within(group).getAllByText("Listened")).toHaveLength(1);
  });

  test("a tick shows at once everywhere and saves", async () => {
    renderPage();
    const group = graceGroup();
    const box = within(group).getByRole("checkbox", { name: "Mark Living by Grace (Part 2) as listened" });
    expect(box).not.toBeChecked();
    expect(chip(group, "Living by Grace (Part 2)")).not.toHaveAttribute("data-done");
    await userEvent.click(box);
    expect(chip(group, "Living by Grace (Part 2)")).toHaveAttribute("data-done", "true");
    expect(within(group).getAllByText("Listened")).toHaveLength(2);
    expect(seriesToggle(/Living by Grace/)).toHaveTextContent("2 of 2 listened");
    await vi.waitFor(() => expect(actions.togglePodcastEpisodeProgressAction).toHaveBeenCalledTimes(1));
    const form = actions.togglePodcastEpisodeProgressAction.mock.calls[0]![1] as FormData;
    expect(form.get("episodeGuid")).toBe("grace-2");
    // The form carries the state before the tick: the action reads it as "was listened".
    expect(form.get("listened")).toBe("false");
  });

  test("unticking a listened episode saves it as was-listened", async () => {
    renderPage();
    const group = graceGroup();
    const box = within(group).getByRole("checkbox", { name: "Mark Living by Grace (Part 1) as listened" });
    expect(box).toBeChecked();
    await userEvent.click(box);
    expect(chip(group, "Living by Grace (Part 1)")).not.toHaveAttribute("data-done");
    expect(within(group).queryAllByText("Listened")).toHaveLength(0);
    await vi.waitFor(() => expect(actions.togglePodcastEpisodeProgressAction).toHaveBeenCalledTimes(1));
    const form = actions.togglePodcastEpisodeProgressAction.mock.calls[0]![1] as FormData;
    expect(form.get("listened")).toBe("true");
  });

  test("the checkbox is disabled while its save is pending", async () => {
    const save = deferred<{ error: string | null }>();
    actions.togglePodcastEpisodeProgressAction.mockReturnValueOnce(save.promise);
    renderPage();
    const box = within(graceGroup()).getByRole("checkbox", { name: "Mark Living by Grace (Part 2) as listened" });
    await userEvent.click(box);
    expect(box).toBeChecked();
    await vi.waitFor(() => expect(box).toBeDisabled());
    await act(async () => save.resolve({ error: null }));
    await vi.waitFor(() => expect(box).toBeEnabled());
  });

  test("a failed save shows its message under the episode and keeps the tick", async () => {
    actions.togglePodcastEpisodeProgressAction.mockResolvedValueOnce({ error: "Couldn’t save that." });
    renderPage();
    const group = graceGroup();
    const box = within(group).getByRole("checkbox", { name: "Mark Living by Grace (Part 2) as listened" });
    await userEvent.click(box);
    expect(await within(group).findByText("Couldn’t save that.")).toBeInTheDocument();
    // No rollback today: the tick stays and the message explains.
    expect(chip(group, "Living by Grace (Part 2)")).toHaveAttribute("data-done", "true");
  });

  test("tapping a row ticks it, but its link does not", async () => {
    renderPage();
    const group = graceGroup();
    await userEvent.click(within(group).getByText("Jul 13, 2026 · 17 min"));
    expect(chip(group, "Living by Grace (Part 2)")).toHaveAttribute("data-done", "true");
    await vi.waitFor(() => expect(actions.togglePodcastEpisodeProgressAction).toHaveBeenCalledTimes(1));

    const link = within(group).getByRole("link", { name: "Living by Grace (Part 1)" });
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.click(link);
    expect(chip(group, "Living by Grace (Part 1)")).toHaveAttribute("data-done", "true");
    expect(actions.togglePodcastEpisodeProgressAction).toHaveBeenCalledTimes(1);
  });

  test("marks a whole series listened at once and saves every episode", async () => {
    const save = deferred<{ error: string | null }>();
    actions.markSelectedPodcastEpisodesListenedAction.mockReturnValueOnce(save.promise);
    renderPage();
    const group = graceGroup();
    await userEvent.click(within(group).getByRole("button", { name: "Mark all as listened" }));
    expect(seriesToggle(/Living by Grace/)).toHaveTextContent("2 of 2 listened");
    expect(await within(group).findByRole("button", { name: "Saving..." })).toBeDisabled();
    const form = actions.markSelectedPodcastEpisodesListenedAction.mock.calls[0]![1] as FormData;
    expect(form.getAll("episodeGuid")).toEqual(["grace-2", "grace-1"]);
    expect(form.get("listened")).toBe("true");
    await act(async () => save.resolve({ error: null }));
    expect(await within(group).findByRole("button", { name: "Mark all as unlistened" })).toBeEnabled();
  });

  test("unmarks a fully listened series, and shows a series error", async () => {
    actions.markSelectedPodcastEpisodesListenedAction.mockResolvedValueOnce({ error: "Select at least one podcast episode." });
    renderPage({ listenedEpisodeGuids: ["grace-1", "grace-2"] });
    const group = graceGroup();
    await userEvent.click(within(group).getByRole("button", { name: "Mark all as unlistened" }));
    expect(seriesToggle(/Living by Grace/)).toHaveTextContent("0 of 2 listened");
    expect(await within(group).findByText("Select at least one podcast episode.")).toBeInTheDocument();
    const form = actions.markSelectedPodcastEpisodesListenedAction.mock.calls[0]![1] as FormData;
    expect(form.get("listened")).toBe("false");
  });

  test("series actions are disabled while the series is folded", () => {
    renderPage();
    const faith = seriesToggle(/Faith Stand/).closest("section")!;
    expect(within(faith).getByRole("button", { name: "Mark all as listened", hidden: true })).toBeDisabled();
    expect(within(faith).getByRole("button", { name: "Listen as a daily journey", hidden: true })).toBeDisabled();
  });

  test("the preview keeps ticks on the page and saves nothing", async () => {
    renderPage({ previewMode: true });
    const group = graceGroup();
    const box = within(group).getByRole("checkbox", { name: "Mark Living by Grace (Part 2) as listened" });
    await userEvent.click(box);
    expect(box).toBeChecked();
    await userEvent.click(within(group).getByRole("button", { name: "Mark all as unlistened" }));
    expect(seriesToggle(/Living by Grace/)).toHaveTextContent("0 of 2 listened");
    await userEvent.click(within(group).getByText("Jul 13, 2026 · 17 min"));
    expect(box).toBeChecked();
    expect(actions.togglePodcastEpisodeProgressAction).not.toHaveBeenCalled();
    expect(actions.markSelectedPodcastEpisodesListenedAction).not.toHaveBeenCalled();
  });

  test("search filters titles ignoring case, and says when nothing matches", async () => {
    renderPage();
    const search = screen.getByRole("searchbox", { name: "Search episodes" });
    await userEvent.type(search, "  FAITH ");
    expect(querySeriesToggle(/Living by Grace/)).toBeUndefined();
    const faith = seriesToggle(/Faith Stand/);
    // A group keeps its own fold through a search: Faith Stand stays folded.
    expect(faith).toHaveAttribute("aria-expanded", "false");
    await userEvent.clear(search);
    await userEvent.type(search, "nothing like this");
    expect(screen.getByText("No podcast episodes match your search.")).toBeInTheDocument();
    await userEvent.clear(search);
    expect(seriesToggle(/Living by Grace/)).toBeInTheDocument();
  });

  test("listening to a series as a journey opens the picker", async () => {
    renderPage();
    await userEvent.click(within(graceGroup()).getByRole("button", { name: "Listen as a daily journey" }));
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Choose your journey")).toBeInTheDocument();
  });

  test("a plan shows its title and progress in the subtitle", () => {
    renderPage({ track: "series:living-by-grace", startedOn: "2026-07-12" });
    expect(screen.getByText("Living by Grace · 1 of 2 listened")).toBeInTheDocument();
  });
});
