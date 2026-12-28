// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import type { Teaching } from "@/lib/db/queries/teachings";
import { LibraryTable } from "./LibraryTable";
import { PlayerProvider } from "./PlayerContext";
import { minutes, resetListening } from "./listening-store";

const teaching = (id: number, title: string, series = "Faith & Growth") =>
  ({ id, sn: id, title, series, date: "Jun 2, 2021", audioUrl: `https://media.test/${id}.mp3`, fileKey: "", duration: null, createdAt: new Date(0) }) as Teaching;

let paused = true;
beforeEach(() => {
  window.localStorage.clear();
  resetListening();
  paused = true;
  vi.spyOn(HTMLMediaElement.prototype, "paused", "get").mockImplementation(() => paused);
  vi.spyOn(HTMLMediaElement.prototype, "play").mockImplementation(async function (this: HTMLMediaElement) { paused = false; fireEvent.play(this); });
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(function (this: HTMLMediaElement) { paused = true; fireEvent.pause(this); });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function open() {
  const { container } = render(<PlayerProvider><LibraryTable teachings={[teaching(1, "Walking in Love - Jun. 2, 2021"), teaching(2, "New Tongues - 7 Jul, 2024"), teaching(3, "Purpose Driven", "Purpose")]} /></PlayerProvider>);
  return { audio: container.querySelector("audio")!, list: within(screen.getByRole("region", { name: "Faith & Growth" })) };
}

test("a teaching plays inside the tap, then pauses", async () => {
  const { audio, list } = open();
  await act(async () => { fireEvent.click(list.getByRole("button", { name: "Play Walking in Love" })); });
  expect(audio.src).toBe("https://media.test/1.mp3");
  fireEvent.playing(audio);
  await act(async () => { fireEvent.click(list.getByRole("button", { name: "Pause Walking in Love" })); });
  expect(list.getByRole("button", { name: "Play Walking in Love" })).toBeInTheDocument();
});

test("a recording that can't be reached says so, and a tap tries it again", async () => {
  const { audio, list } = open();
  await act(async () => { fireEvent.click(list.getByRole("button", { name: "Play Walking in Love" })); });
  fireEvent.error(audio);
  expect(list.getByRole("alert")).toHaveTextContent("Couldn’t play this. Tap to try again.");
  await act(async () => { fireEvent.click(list.getByRole("button", { name: "Play Walking in Love" })); });
  expect(list.queryByRole("alert")).toBeNull();
  expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
});

test("the next teaching starts when one ends", async () => {
  const { audio, list } = open();
  await act(async () => { fireEvent.click(list.getByRole("button", { name: "Play Walking in Love" })); });
  await act(async () => { fireEvent.ended(audio); });
  expect(audio.src).toBe("https://media.test/2.mp3");
});

test("search and series narrow the list", () => {
  open();
  fireEvent.click(screen.getByRole("button", { name: "Purpose" }));
  expect(screen.queryByRole("region", { name: "Faith & Growth" })).toBeNull();
  fireEvent.change(screen.getByRole("searchbox"), { target: { value: "tongues" } });
  expect(screen.getByText("No teachings match that. Try another word or series.")).toBeInTheDocument();
});

/** The recording is ready, this long, and at this point. */
function reach(audio: HTMLAudioElement, at: number, of: number) {
  Object.defineProperty(audio, "duration", { value: of, configurable: true });
  fireEvent.loadedMetadata(audio);
  fireEvent.durationChange(audio);
  audio.currentTime = at;
  fireEvent.timeUpdate(audio);
}

test("it remembers where someone stopped, says what's left and carries on from there", async () => {
  const first = open();
  await act(async () => { fireEvent.click(first.list.getByRole("button", { name: "Play Walking in Love" })); });
  reach(first.audio, 1200, 3000);
  await act(async () => { fireEvent.click(first.list.getByRole("button", { name: "Pause Walking in Love" })); });
  expect(first.list.getByText(/30 min left/)).toBeInTheDocument();
  cleanup();
  resetListening();

  const { audio } = open();
  const again = within(screen.getByRole("region", { name: "Continue listening" }));
  await act(async () => { fireEvent.click(again.getByRole("button", { name: "Play Walking in Love" })); });
  Object.defineProperty(audio, "duration", { value: 3000, configurable: true });
  fireEvent.loadedMetadata(audio);
  expect(audio.currentTime).toBe(1200);
});

test("skipping stays inside the teaching, and the seek bar jumps only on letting go", async () => {
  const { audio, list } = open();
  await act(async () => { fireEvent.click(list.getByRole("button", { name: "Play Walking in Love" })); });
  reach(audio, 10, 3000);
  fireEvent.click(screen.getByRole("button", { name: "Back 15 seconds" }));
  expect(audio.currentTime).toBe(0);
  fireEvent.click(screen.getByRole("button", { name: "Forward 30 seconds" }));
  expect(audio.currentTime).toBe(30);
  const bar = screen.getByRole("slider", { name: "Seek" });
  fireEvent.change(bar, { target: { value: "600" } });
  expect(audio.currentTime).toBe(30);
  fireEvent.pointerUp(bar);
  expect(audio.currentTime).toBe(600);
});

test("a chosen speed carries to the next teaching", async () => {
  const { audio, list } = open();
  await act(async () => { fireEvent.click(list.getByRole("button", { name: "Play Walking in Love" })); });
  fireEvent.change(screen.getByRole("combobox", { name: "Playback speed" }), { target: { value: "1.5" } });
  await act(async () => { fireEvent.click(list.getByRole("button", { name: "Play New Tongues" })); });
  expect(audio.playbackRate).toBe(1.5);
});

test("lengths read in hours and minutes", () => {
  expect(minutes(3120)).toBe("52 min");
  expect(minutes(3840)).toBe("1 hr 4 min");
  expect(minutes(3600)).toBe("1 hr");
});
