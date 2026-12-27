// @vitest-environment happy-dom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

import { AdaptiveVideo } from "./adaptive-video";

const hls = vi.hoisted(() => ({ supported: true, last: null as null | { loadSource: ReturnType<typeof vi.fn>; destroy: ReturnType<typeof vi.fn>; recoverMediaError: ReturnType<typeof vi.fn>; fail: (data: object) => void } }));
vi.mock("hls.js/light", () => ({ default: class {
  static isSupported = () => hls.supported;
  static Events = { ERROR: "error" };
  static ErrorTypes = { MEDIA_ERROR: "media", NETWORK_ERROR: "network" };
  loadSource = vi.fn(); attachMedia = vi.fn(); destroy = vi.fn(); recoverMediaError = vi.fn(); fail: (data: object) => void = () => {};
  constructor() { hls.last = this; }
  on(_: string, handler: (event: string, data: object) => void) { this.fail = data => handler("error", data); }
} }));

const src = "https://media.example.com/a/master.m3u8";
beforeEach(() => { hls.supported = true; hls.last = null; });
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

it("plays through hls.js, and lets go of it on closing", async () => {
  const { unmount } = render(<AdaptiveVideo src={src} title="Salvation" />);
  await waitFor(() => expect(hls.last?.loadSource).toHaveBeenCalledWith(src));
  unmount();
  expect(hls.last!.destroy).toHaveBeenCalled();
});

it("hands the playlist to the browser where hls.js can't run (iPhone)", async () => {
  hls.supported = false;
  vi.spyOn(HTMLMediaElement.prototype, "canPlayType").mockReturnValue("maybe");
  render(<AdaptiveVideo src={src} title="Salvation" />);
  await waitFor(() => expect(screen.getByTitle("Salvation")).toHaveAttribute("src", src));
});

it("mends one decoding fault, and says so when it can't carry on", async () => {
  const onReady = vi.fn();
  render(<AdaptiveVideo src={src} title="Salvation" onReady={onReady} />);
  await waitFor(() => expect(hls.last).not.toBeNull());
  act(() => { hls.last!.fail({ fatal: false, type: "network" }); hls.last!.fail({ fatal: true, type: "media" }); });
  expect(hls.last!.recoverMediaError).toHaveBeenCalledOnce();
  expect(screen.queryByRole("alert")).toBeNull();
  act(() => hls.last!.fail({ fatal: true, type: "network" }));
  expect(screen.getByRole("alert")).toHaveTextContent("Couldn’t play this video");
  expect(onReady).toHaveBeenCalled();
});
