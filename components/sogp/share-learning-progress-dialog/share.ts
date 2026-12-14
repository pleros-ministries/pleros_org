import {
  buildLearningProgressShareMessage,
  buildLearningProgressVideoShareMessage,
  type LearningProgressShareTemplate,
} from "@/lib/sogp/learning-progress-share";
import {
  PRE_SOGP_SHARE_PLATFORMS,
  buildPreSogpShareIntentUrl,
  type PreSogpShareIntentPlatform,
} from "@/lib/sogp/share";

export type ShareMode = "image" | "video";

export type ShareResult = {
  id: number;
  kind: ShareMode;
  imageUrl?: string;
  referralUrl: string;
};

export type ShareInput = {
  track: "sogp" | "pre_sogp";
  dayNumber?: number;
  quote?: string;
  template?: LearningProgressShareTemplate;
  kind: ShareMode;
};

const INTENT_PLATFORMS = PRE_SOGP_SHARE_PLATFORMS.filter(
  (platform): platform is PreSogpShareIntentPlatform =>
    platform !== "copy" && platform !== "native",
);

export const IMAGE_FILE_NAME = "sogp-learning-progress.png";

export function videoFileName(mimeType: string): string {
  return `sogp-learning-progress.${mimeType.includes("mp4") ? "mp4" : "webm"}`;
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

/** Saves the share and returns its referral link (and, for a card, where to fetch the image). */
export async function submitShare(input: ShareInput): Promise<ShareResult> {
  const response = await fetch("/api/sogp/learning-progress-shares", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  // Says what failed: a video save used to read "reflection" (14 December 2026).
  const fallback = input.kind === "video" ? "Could not save your video." : "Could not save your reflection.";
  if (!response.ok) {
    const failure = (await response.json().catch(() => null)) as { error?: string } | null;
    throw new Error(failure?.error ?? fallback);
  }
  const payload = (await response.json().catch(() => null)) as ShareResult | null;
  if (!payload) throw new Error(fallback);
  return payload;
}

/** Downloads the generated card image. */
export async function fetchShareImage(imageUrl: string): Promise<Blob> {
  const response = await fetch(imageUrl, { credentials: "same-origin" });
  if (!response.ok) throw new Error("Image could not be generated.");
  return response.blob();
}

export function shareMessage(share: ShareResult, quote: string): string {
  return share.kind === "video"
    ? buildLearningProgressVideoShareMessage()
    : buildLearningProgressShareMessage({ quote: quote.trim() });
}

export function buildShareHrefs(
  referralUrl: string,
  message: string,
): Record<PreSogpShareIntentPlatform, string> {
  return Object.fromEntries(
    INTENT_PLATFORMS.map((platform) => [
      platform,
      buildPreSogpShareIntentUrl({ platform, postUrl: referralUrl, message }),
    ]),
  ) as Record<PreSogpShareIntentPlatform, string>;
}

export function dialogDescription(share: ShareResult | null, mode: ShareMode): string {
  if (share) {
    return share.kind === "video"
      ? "Your video is ready — share it or download it."
      : "Your card is ready — share it or download it.";
  }
  return mode === "video"
    ? "Record a short video and we'll add our branding to it."
    : "Write a short reflection and we'll turn it into a shareable card.";
}

function canShareFile(file: File): boolean {
  return (
    typeof navigator !== "undefined" &&
    "canShare" in navigator &&
    navigator.canShare({ files: [file] })
  );
}

/**
 * Shares the file through the system sheet, or falls back to a plain download
 * when file sharing isn't supported. Cancelling the sheet does nothing more.
 */
export async function shareOrDownload({
  file,
  text,
  url,
  downloadHref,
}: {
  file: File;
  text: string;
  url: string;
  downloadHref: string | null;
}): Promise<void> {
  try {
    if (canShareFile(file)) {
      await navigator.share({ files: [file], text, url });
      return;
    }
  } catch (shareError) {
    if ((shareError as DOMException)?.name === "AbortError") return;
  }
  const anchor = document.createElement("a");
  anchor.href = downloadHref ?? "";
  anchor.download = file.name;
  anchor.click();
}
