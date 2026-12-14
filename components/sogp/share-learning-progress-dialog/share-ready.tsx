import { RotateCcw, Share2 } from "lucide-react";

import { ShareIntentButtons } from "../share-intent-buttons";
import { ErrorAlert, PreviewSpinner } from "./parts";
import { buildShareHrefs, type ShareResult } from "./share";

function SharePreview({
  isVideo,
  previewUrl,
  loadingImage,
}: {
  isVideo: boolean;
  previewUrl: string | null;
  loadingImage: boolean;
}) {
  if (isVideo) {
    return previewUrl ? (
      <video controls playsInline src={previewUrl} className="w-full" />
    ) : (
      <PreviewSpinner aspect="aspect-[9/16]" />
    );
  }
  if (loadingImage || !previewUrl) return <PreviewSpinner aspect="aspect-square" />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={previewUrl} alt="Your learning progress card" className="w-full" />;
}

function ShareActions({
  isVideo,
  previewUrl,
  canShare,
  downloadName,
  onShare,
  onReset,
}: {
  isVideo: boolean;
  previewUrl: string | null;
  canShare: boolean;
  downloadName: string;
  onShare: () => void;
  onReset: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={!canShare}
        onClick={onShare}
        className="inline-flex h-8 items-center gap-2 rounded-[10px] bg-[var(--color-brand-blue)] px-3.5 text-[13px] font-medium text-white disabled:opacity-50"
      >
        <Share2 className="size-3.5" />{" "}
        {isVideo ? "Share video" : "Share image"}
      </button>
      <a
        href={previewUrl ?? undefined}
        download={downloadName}
        className={`inline-flex h-9 items-center gap-2 rounded-[10px] border border-[var(--color-brand-blue)] px-3.5 text-[13px] font-medium text-[var(--color-brand-blue)] ${previewUrl ? "" : "pointer-events-none opacity-50"}`}
      >
        {isVideo ? "Download video" : "Download image"}
      </a>
      <button
        type="button"
        onClick={onReset}
        className="inline-flex h-9 items-center gap-2 rounded-[10px] border border-[var(--color-line-strong)] px-3.5 text-[13px] font-medium text-[var(--color-text-strong)]"
      >
        <RotateCcw className="size-3.5" />{" "}
        {isVideo ? "Record a different one" : "Write a different one"}
      </button>
    </div>
  );
}

/** The finished card or video, ready to share or download, with the invite links under it. */
export function ShareReady({
  share,
  previewUrl,
  loadingImage,
  error,
  canShare,
  downloadName,
  message,
  onShare,
  onReset,
}: {
  share: ShareResult;
  previewUrl: string | null;
  loadingImage: boolean;
  error: string | null;
  canShare: boolean;
  downloadName: string;
  message: string;
  onShare: () => void;
  onReset: () => void;
}) {
  const isVideo = share.kind === "video";
  return (
    <div className="grid gap-4">
      <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface-muted)]">
        <SharePreview isVideo={isVideo} previewUrl={previewUrl} loadingImage={loadingImage} />
      </div>
      <ErrorAlert message={error} />
      <ShareActions
        isVideo={isVideo}
        previewUrl={previewUrl}
        canShare={canShare}
        downloadName={downloadName}
        onShare={onShare}
        onReset={onReset}
      />
      <div className="grid gap-2 border-t border-[var(--color-line)] pt-4">
        <p className="text-xs font-medium text-[var(--color-text-muted)]">
          Invite others to join SOGP with your link
        </p>
        <ShareIntentButtons
          hrefs={buildShareHrefs(share.referralUrl, message)}
          copyValue={share.referralUrl}
          nativeShare={{
            title: "SOGP learning progress",
            text: message,
            url: share.referralUrl,
          }}
        />
      </div>
    </div>
  );
}
