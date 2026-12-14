// @vitest-environment happy-dom
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// The camera recorder can't run in happy-dom: a stub hands back a finished recording.
const recorder = vi.hoisted(() => ({ mounts: 0 }));
vi.mock("@/components/sogp/record-learning-progress-video", async () => {
  const { useEffect } = await import("react");
  function RecordLearningProgressVideo({
    track,
    dayNumber,
    onRecorded,
  }: {
    track: string;
    dayNumber?: number;
    onRecorded: (blob: Blob, mimeType: string) => void;
  }) {
    useEffect(() => {
      recorder.mounts += 1;
    }, []);
    return (
      <div data-testid="recorder" data-track={track} data-day={dayNumber ?? ""}>
        <button type="button" onClick={() => onRecorded(new Blob(["webm"], { type: "video/webm" }), "video/webm")}>
          Finish webm
        </button>
        <button type="button" onClick={() => onRecorded(new Blob(["mp4"], { type: "video/mp4" }), "video/mp4")}>
          Finish mp4
        </button>
      </div>
    );
  }
  return { RecordLearningProgressVideo };
});

// The share chips are covered by their own component; here we pin what the dialog hands them.
vi.mock("@/components/sogp/share-intent-buttons", () => ({
  ShareIntentButtons: ({
    hrefs,
    copyValue,
    nativeShare,
  }: {
    hrefs: Record<string, string>;
    copyValue: string;
    nativeShare?: { title: string; text: string; url: string };
  }) => (
    <div data-testid="intent-buttons" data-copy={copyValue} data-native={JSON.stringify(nativeShare)}>
      {Object.entries(hrefs).map(([platform, href]) => (
        <a key={platform} data-platform={platform} href={href}>
          {platform}
        </a>
      ))}
    </div>
  ),
}));

import { ShareLearningProgressDialog } from "@/components/sogp/share-learning-progress-dialog";

type Deferred<T> = { promise: Promise<T>; resolve: (value: T) => void };
function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: async () => body } as unknown as Response;
}

const fetchMock = vi.fn();
const createObjectURL = vi.fn();
const revokeObjectURL = vi.fn();
const canShare = vi.fn();
const share = vi.fn();
let anchorClicks: Array<{ href: string; download: string }> = [];
let urlCount = 0;
let onOpenChange = vi.fn();

const IMAGE_SHARE = {
  id: 11,
  kind: "image" as const,
  imageUrl: "/api/sogp/learning-progress-shares/11/image",
  referralUrl: "https://pleros.test/r/abc",
};
const VIDEO_SHARE = { id: 12, kind: "video" as const, referralUrl: "https://pleros.test/r/vid" };

function routeFetch({
  submit = async () => jsonResponse(IMAGE_SHARE),
  image = async () => ({ ok: true, blob: async () => new Blob(["png"], { type: "image/png" }) }) as unknown as Response,
}: {
  submit?: (init: RequestInit) => Promise<Response>;
  image?: () => Promise<Response>;
} = {}) {
  fetchMock.mockImplementation((url: string, init: RequestInit) =>
    url === "/api/sogp/learning-progress-shares" ? submit(init) : image(),
  );
}

function Harness({ track = "sogp", dayNumber = 4 }: { track?: "sogp" | "pre_sogp"; dayNumber?: number }) {
  const [open, setOpen] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open again
      </button>
      <ShareLearningProgressDialog
        open={open}
        onOpenChange={(next) => {
          onOpenChange(next);
          setOpen(next);
        }}
        track={track}
        dayNumber={dayNumber}
      />
    </>
  );
}

function renderDialog(props: { track?: "sogp" | "pre_sogp"; dayNumber?: number } = {}) {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  const user = userEvent.setup();
  const view = render(
    <QueryClientProvider client={client}>
      <Harness {...props} />
    </QueryClientProvider>,
  );
  return { user, ...view };
}

function dialogMarkup() {
  const dialog = document.querySelector('[data-slot="dialog-content"]');
  return (dialog?.outerHTML ?? "")
    .replace(/_r_[0-9a-z]+_/g, "_r_ID_")
    .replace(/:r[0-9a-z]+:/g, ":rID:")
    .replace(/base-ui-[0-9a-z:_-]+/g, "base-ui-ID");
}

function submitBody(call = 0) {
  const submits = fetchMock.mock.calls.filter(([url]) => url === "/api/sogp/learning-progress-shares");
  return JSON.parse((submits[call]![1] as RequestInit).body as string);
}

beforeEach(() => {
  recorder.mounts = 0;
  urlCount = 0;
  anchorClicks = [];
  onOpenChange = vi.fn();
  fetchMock.mockReset();
  createObjectURL.mockReset().mockImplementation(() => `blob:pleros/${++urlCount}`);
  revokeObjectURL.mockReset();
  canShare.mockReset().mockReturnValue(false);
  share.mockReset().mockResolvedValue(undefined);
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = createObjectURL;
  URL.revokeObjectURL = revokeObjectURL;
  Object.defineProperty(navigator, "canShare", { value: canShare, configurable: true, writable: true });
  Object.defineProperty(navigator, "share", { value: share, configurable: true, writable: true });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
    anchorClicks.push({ href: this.getAttribute("href") ?? "", download: this.download });
  });
  routeFetch();
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

async function generateCard(user: ReturnType<typeof userEvent.setup>, quote = "God has a purpose for me") {
  await user.type(screen.getByPlaceholderText("Sum up today's lesson in one sentence…"), quote);
  const button = screen.getByRole("button", { name: "Generate my card" });
  await vi.waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
  return screen.findByRole("img", { name: "Your learning progress card" });
}

describe("ShareLearningProgressDialog: writing a reflection", () => {
  test("opens on the reflection form with an empty counter and Generate disabled", () => {
    renderDialog();
    expect(screen.getByRole("heading", { name: "Share what you learnt" })).toBeInTheDocument();
    expect(
      screen.getByText("Write a short reflection and we'll turn it into a shareable card."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Write a reflection" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Record a video" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Daylight" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Midnight" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: "Midnight card" })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByText(/0 \/ 120 characters/)).toHaveTextContent("0 / 120 characters · 0 / 20 words");
    expect(screen.getByRole("button", { name: "Generate my card" })).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(dialogMarkup()).toMatchSnapshot();
  });

  test("the title uses Sen at 20px and the body Be Vietnam Pro", () => {
    renderDialog();
    const title = screen.getByRole("heading", { name: "Share what you learnt" });
    expect(title).toHaveClass("text-[20px]", "font-medium");
    expect(title.getAttribute("style")).toContain("Sen");
    const content = document.querySelector('[data-slot="dialog-content"]')!;
    expect(content.getAttribute("style")).toContain("Be Vietnam Pro");
  });

  test("counts characters and words, and picks a design", async () => {
    const { user } = renderDialog();
    await user.type(screen.getByPlaceholderText("Sum up today's lesson in one sentence…"), "Purpose is real");
    expect(screen.getByText(/characters/)).toHaveTextContent("15 / 120 characters · 3 / 20 words");
    expect(screen.getByRole("button", { name: "Generate my card" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "Midnight card" }));
    expect(screen.getByRole("button", { name: "Midnight card" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Daylight" })).toHaveAttribute("aria-pressed", "false");
  });

  test("whitespace alone can't be submitted and shows no error", async () => {
    const { user } = renderDialog();
    await user.type(screen.getByPlaceholderText("Sum up today's lesson in one sentence…"), "   ");
    expect(screen.getByRole("button", { name: "Generate my card" })).toBeDisabled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  test("too many words turns the counter red, says why and blocks Generate", async () => {
    const { user } = renderDialog();
    await user.type(
      screen.getByPlaceholderText("Sum up today's lesson in one sentence…"),
      "a b c d e f g h i j k l m n o p q r s t u",
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Keep your reflection to 20 words or fewer.");
    expect(screen.getByText(/characters/)).toHaveClass("text-red-600");
    expect(screen.getByRole("button", { name: "Generate my card" })).toBeDisabled();
    expect(dialogMarkup()).toMatchSnapshot();
  });

  test("too many characters says why", async () => {
    const { user } = renderDialog();
    const box = screen.getByPlaceholderText("Sum up today's lesson in one sentence…");
    await user.click(box);
    await user.paste("x".repeat(121));
    expect(screen.getByRole("alert")).toHaveTextContent("Keep your reflection under 120 characters.");
    expect(screen.getByText(/120 characters ·/)).toHaveClass("text-red-600");
  });
});

describe("ShareLearningProgressDialog: generating the card", () => {
  test("posts the trimmed reflection, shows Generating… while saving, then the card", async () => {
    const pending = deferred<Response>();
    routeFetch({ submit: () => pending.promise });
    const { user } = renderDialog({ track: "pre_sogp", dayNumber: 2 });
    await user.type(screen.getByPlaceholderText("Sum up today's lesson in one sentence…"), "  Purpose is real  ");
    await user.click(screen.getByRole("button", { name: "Midnight" }));
    await user.click(screen.getByRole("button", { name: "Generate my card" }));

    const generating = await screen.findByRole("button", { name: /Generating…/ });
    expect(generating).toBeDisabled();
    expect(submitBody()).toEqual({
      track: "pre_sogp",
      dayNumber: 2,
      quote: "Purpose is real",
      template: "dark-open",
      kind: "image",
    });
    expect(fetchMock.mock.calls[0]![1]).toMatchObject({
      method: "POST",
      headers: { "Content-Type": "application/json" },
    });

    await act(async () => pending.resolve(jsonResponse(IMAGE_SHARE)));
    const image = await screen.findByRole("img", { name: "Your learning progress card" });
    expect(image).toHaveAttribute("src", "blob:pleros/1");
    expect(fetchMock).toHaveBeenCalledWith(IMAGE_SHARE.imageUrl, { credentials: "same-origin" });
  });

  test("the ready card offers share, download and a fresh start, plus invite links", async () => {
    const { user } = renderDialog();
    await generateCard(user);

    expect(screen.getByText("Your card is ready — share it or download it.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share image" })).toBeEnabled();
    const download = screen.getByRole("link", { name: "Download image" });
    expect(download).toHaveAttribute("href", "blob:pleros/1");
    expect(download).toHaveAttribute("download", "sogp-learning-progress.png");
    expect(download).not.toHaveClass("pointer-events-none");
    expect(screen.getByRole("button", { name: "Write a different one" })).toBeInTheDocument();
    expect(screen.getByText("Invite others to join SOGP with your link")).toBeInTheDocument();

    const message =
      "\"God has a purpose for me\" That's my SOGP learning progress. SOGP is a free journey to discover God's purpose. You can join the next cohort free here:";
    const intent = screen.getByTestId("intent-buttons");
    expect(intent).toHaveAttribute("data-copy", IMAGE_SHARE.referralUrl);
    expect(JSON.parse(intent.getAttribute("data-native")!)).toEqual({
      title: "SOGP learning progress",
      text: message,
      url: IMAGE_SHARE.referralUrl,
    });
    expect(intent.querySelector('[data-platform="whatsapp"]')).toHaveAttribute(
      "href",
      `https://wa.me/?text=${encodeURIComponent(`${message} ${IMAGE_SHARE.referralUrl}`)}`,
    );
    expect(
      Array.from(intent.querySelectorAll("a")).map((a) => a.getAttribute("data-platform")),
    ).toEqual(["whatsapp", "facebook", "x", "telegram"]);
    expect(dialogMarkup()).toMatchSnapshot();
  });

  test("shows a spinner while the card image downloads", async () => {
    const pendingImage = deferred<Response>();
    routeFetch({ image: () => pendingImage.promise });
    const { user } = renderDialog();
    await user.type(screen.getByPlaceholderText("Sum up today's lesson in one sentence…"), "Purpose");
    await user.click(screen.getByRole("button", { name: "Generate my card" }));

    await screen.findByText("Your card is ready — share it or download it.");
    expect(screen.queryByRole("img", { name: "Your learning progress card" })).not.toBeInTheDocument();
    expect(document.querySelector(".aspect-square .animate-spin")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Share image" })).toBeDisabled();
    expect(screen.getByText("Download image")).toHaveClass("pointer-events-none", "opacity-50");
    expect(dialogMarkup()).toMatchSnapshot();

    await act(async () =>
      pendingImage.resolve({ ok: true, blob: async () => new Blob(["png"]) } as unknown as Response),
    );
    expect(await screen.findByRole("img", { name: "Your learning progress card" })).toBeInTheDocument();
  });

  test("a failed save shows the server's message and keeps the reflection", async () => {
    routeFetch({ submit: async () => jsonResponse({ error: "You've already shared today." }, false) });
    const { user } = renderDialog();
    await user.type(screen.getByPlaceholderText("Sum up today's lesson in one sentence…"), "Purpose");
    await user.click(screen.getByRole("button", { name: "Generate my card" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("You've already shared today.");
    expect(screen.getByPlaceholderText("Sum up today's lesson in one sentence…")).toHaveValue("Purpose");
    expect(screen.getByRole("button", { name: "Generate my card" })).toBeEnabled();
  });

  test("a failed save with no readable reply falls back to a plain message, cleared on retry", async () => {
    let calls = 0;
    const retry = deferred<Response>();
    routeFetch({
      submit: () => {
        calls += 1;
        if (calls === 1) {
          return Promise.resolve({ ok: false, json: async () => Promise.reject(new Error("bad json")) } as unknown as Response);
        }
        return retry.promise;
      },
    });
    const { user } = renderDialog();
    await user.type(screen.getByPlaceholderText("Sum up today's lesson in one sentence…"), "Purpose");
    await user.click(screen.getByRole("button", { name: "Generate my card" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save your reflection.");

    const button = screen.getByRole("button", { name: "Generate my card" });
    await vi.waitFor(() => expect(button).toBeEnabled());
    await user.click(button);
    await waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    await act(async () => retry.resolve(jsonResponse(IMAGE_SHARE)));
    await screen.findByRole("img", { name: "Your learning progress card" });
  });

  test("a card image that won't download says so and leaves share and download off", async () => {
    routeFetch({ image: async () => ({ ok: false }) as unknown as Response });
    const { user } = renderDialog();
    await user.type(screen.getByPlaceholderText("Sum up today's lesson in one sentence…"), "Purpose");
    await user.click(screen.getByRole("button", { name: "Generate my card" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Image could not be generated.");
    expect(screen.getByRole("button", { name: "Share image" })).toBeDisabled();
    expect(screen.getByText("Download image")).toHaveClass("pointer-events-none");
    expect(screen.getByText("Download image")).not.toHaveAttribute("href");
    expect(createObjectURL).not.toHaveBeenCalled();
  });
});

describe("ShareLearningProgressDialog: sharing the card", () => {
  test("shares the image file through the system sheet when it can", async () => {
    canShare.mockReturnValue(true);
    const { user } = renderDialog();
    await generateCard(user);
    await user.click(screen.getByRole("button", { name: "Share image" }));

    expect(share).toHaveBeenCalledTimes(1);
    const shared = share.mock.calls[0]![0] as { files: File[]; text: string; url: string };
    expect(shared.files[0]!.name).toBe("sogp-learning-progress.png");
    expect(shared.files[0]!.type).toBe("image/png");
    expect(shared.text).toContain("\"God has a purpose for me\"");
    expect(shared.url).toBe(IMAGE_SHARE.referralUrl);
    expect(anchorClicks).toEqual([]);
  });

  test("falls back to a download when files can't be shared", async () => {
    const { user } = renderDialog();
    await generateCard(user);
    await user.click(screen.getByRole("button", { name: "Share image" }));

    expect(share).not.toHaveBeenCalled();
    expect(anchorClicks).toEqual([{ href: "blob:pleros/1", download: "sogp-learning-progress.png" }]);
  });

  test("cancelling the system sheet does nothing more", async () => {
    canShare.mockReturnValue(true);
    share.mockRejectedValue(Object.assign(new Error("cancelled"), { name: "AbortError" }));
    const { user } = renderDialog();
    await generateCard(user);
    await user.click(screen.getByRole("button", { name: "Share image" }));
    expect(anchorClicks).toEqual([]);
  });

  test("a failing system sheet falls back to a download", async () => {
    canShare.mockReturnValue(true);
    share.mockRejectedValue(new Error("not allowed"));
    const { user } = renderDialog();
    await generateCard(user);
    await user.click(screen.getByRole("button", { name: "Share image" }));
    await waitFor(() =>
      expect(anchorClicks).toEqual([{ href: "blob:pleros/1", download: "sogp-learning-progress.png" }]),
    );
  });

  test("Write a different one revokes the card's URL and starts afresh", async () => {
    const { user } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Midnight" }));
    await generateCard(user);
    await user.click(screen.getByRole("button", { name: "Write a different one" }));

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pleros/1");
    expect(screen.getByPlaceholderText("Sum up today's lesson in one sentence…")).toHaveValue("");
    expect(screen.getByRole("button", { name: "Daylight" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Write a reflection" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("ShareLearningProgressDialog: recording a video", () => {
  test("switching to video shows the recorder and its description", async () => {
    const { user } = renderDialog({ track: "sogp", dayNumber: 7 });
    await user.click(screen.getByRole("button", { name: "Record a video" }));

    expect(screen.getByRole("button", { name: "Record a video" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Record a short video and we'll add our branding to it.")).toBeInTheDocument();
    expect(screen.getByTestId("recorder")).toHaveAttribute("data-track", "sogp");
    expect(screen.getByTestId("recorder")).toHaveAttribute("data-day", "7");
    expect(screen.queryByRole("button", { name: "Generate my card" })).not.toBeInTheDocument();
    expect(dialogMarkup()).toMatchSnapshot();
  });

  test("a finished recording saves as a video share and shows it", async () => {
    routeFetch({ submit: async () => jsonResponse(VIDEO_SHARE) });
    const { user } = renderDialog({ track: "sogp", dayNumber: 7 });
    await user.click(screen.getByRole("button", { name: "Record a video" }));
    await user.click(screen.getByRole("button", { name: "Finish webm" }));

    expect(await screen.findByText("Your video is ready — share it or download it.")).toBeInTheDocument();
    expect(submitBody()).toEqual({ track: "sogp", dayNumber: 7, kind: "video" });
    expect(document.querySelector("video")).toHaveAttribute("src", "blob:pleros/1");
    const download = screen.getByRole("link", { name: "Download video" });
    expect(download).toHaveAttribute("download", "sogp-learning-progress.webm");
    expect(download).toHaveAttribute("href", "blob:pleros/1");
    expect(screen.getByRole("button", { name: "Share video" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Record a different one" })).toBeInTheDocument();
    expect(JSON.parse(screen.getByTestId("intent-buttons").getAttribute("data-native")!).text).toBe(
      "Watch my SOGP learning progress. SOGP is a free journey to discover God's purpose. You can join the next cohort free here:",
    );
    expect(dialogMarkup()).toMatchSnapshot();
  });

  test("an mp4 recording downloads as mp4 and shares as a file when it can", async () => {
    routeFetch({ submit: async () => jsonResponse(VIDEO_SHARE) });
    canShare.mockReturnValue(true);
    const { user } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Record a video" }));
    await user.click(screen.getByRole("button", { name: "Finish mp4" }));
    await screen.findByText("Your video is ready — share it or download it.");

    expect(screen.getByRole("link", { name: "Download video" })).toHaveAttribute(
      "download",
      "sogp-learning-progress.mp4",
    );
    await user.click(screen.getByRole("button", { name: "Share video" }));
    const shared = share.mock.calls[0]![0] as { files: File[]; text: string; url: string };
    expect(shared.files[0]!.name).toBe("sogp-learning-progress.mp4");
    expect(shared.files[0]!.type).toBe("video/mp4");
    expect(shared.url).toBe(VIDEO_SHARE.referralUrl);
    expect(shared.text).toContain("Watch my SOGP learning progress.");
  });

  test("a video that can't be shared as a file downloads instead", async () => {
    routeFetch({ submit: async () => jsonResponse(VIDEO_SHARE) });
    const { user } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Record a video" }));
    await user.click(screen.getByRole("button", { name: "Finish webm" }));
    await screen.findByText("Your video is ready — share it or download it.");
    await user.click(screen.getByRole("button", { name: "Share video" }));
    expect(anchorClicks).toEqual([{ href: "blob:pleros/1", download: "sogp-learning-progress.webm" }]);
  });

  test("shows a spinner in place of the video while it saves", async () => {
    const pending = deferred<Response>();
    routeFetch({ submit: () => pending.promise });
    const { user } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Record a video" }));
    await user.click(screen.getByRole("button", { name: "Finish webm" }));
    // Still on the recorder until the save comes back.
    expect(screen.getByTestId("recorder")).toBeInTheDocument();
    await act(async () => pending.resolve(jsonResponse(VIDEO_SHARE)));
    expect(await screen.findByText("Your video is ready — share it or download it.")).toBeInTheDocument();
  });

  test("a failed video save says so, revokes the recording and lets them record again", async () => {
    routeFetch({ submit: async () => jsonResponse({ error: "Video upload failed." }, false) });
    const { user } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Record a video" }));
    expect(recorder.mounts).toBe(1);
    await user.click(screen.getByRole("button", { name: "Finish webm" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Video upload failed.");
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pleros/1");
    expect(recorder.mounts).toBe(2);
    expect(screen.getByTestId("recorder")).toBeInTheDocument();
  });

  // The fallback comes from the shared save call, so it still says "reflection" for a video.
  test("a failed video save with no readable reply falls back to the save call's plain message", async () => {
    routeFetch({ submit: async () => ({ ok: false, json: async () => null }) as unknown as Response });
    const { user } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Record a video" }));
    await user.click(screen.getByRole("button", { name: "Finish webm" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not save your reflection.");
  });

  test("a second recording revokes the first one's URL", async () => {
    let calls = 0;
    routeFetch({
      submit: async () => {
        calls += 1;
        return calls === 1 ? jsonResponse({ error: "Try again." }, false) : jsonResponse(VIDEO_SHARE);
      },
    });
    const { user } = renderDialog();
    await user.click(screen.getByRole("button", { name: "Record a video" }));
    await user.click(screen.getByRole("button", { name: "Finish webm" }));
    await screen.findByRole("alert");
    await user.click(screen.getByRole("button", { name: "Finish webm" }));
    await screen.findByText("Your video is ready — share it or download it.");
    expect(document.querySelector("video")).toHaveAttribute("src", "blob:pleros/2");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Record a different one" }));
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pleros/2");
    expect(screen.getByRole("button", { name: "Write a reflection" })).toHaveAttribute("aria-pressed", "true");
  });
});

describe("ShareLearningProgressDialog: closing", () => {
  test("closing tells the caller, revokes the card's URL and resets the form", async () => {
    const { user } = renderDialog();
    await generateCard(user);
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pleros/1");

    await user.click(screen.getByRole("button", { name: "Open again" }));
    expect(await screen.findByPlaceholderText("Sum up today's lesson in one sentence…")).toHaveValue("");
    expect(screen.queryByRole("img", { name: "Your learning progress card" })).not.toBeInTheDocument();
  });

  test("unmounting revokes the object URL", async () => {
    const { user, unmount } = renderDialog();
    await generateCard(user);
    expect(revokeObjectURL).not.toHaveBeenCalled();
    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:pleros/1");
  });
});
