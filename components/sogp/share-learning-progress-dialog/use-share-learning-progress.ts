import { useState } from "react";
import { useMutation } from "@tanstack/react-query";

import {
  DEFAULT_LEARNING_PROGRESS_SHARE_TEMPLATE,
  validateLearningProgressQuote,
  type LearningProgressShareTemplate,
} from "@/lib/sogp/learning-progress-share";

import {
  IMAGE_FILE_NAME,
  errorMessage,
  fetchShareImage,
  shareMessage,
  shareOrDownload,
  submitShare,
  videoFileName,
  type ShareMode,
  type ShareResult,
} from "./share";
import { useObjectUrl } from "./use-object-url";

type Media = { blob: Blob; url: string };

/** The dialog's state: the reflection or recording, the saved share, and the file to share. */
export function useShareLearningProgress({
  track,
  dayNumber,
}: {
  track: "sogp" | "pre_sogp";
  dayNumber?: number;
}) {
  const [mode, setMode] = useState<ShareMode>("image");
  const [quote, setQuote] = useState("");
  const [template, setTemplate] = useState<LearningProgressShareTemplate>(
    DEFAULT_LEARNING_PROGRESS_SHARE_TEMPLATE,
  );
  const [share, setShare] = useState<ShareResult | null>(null);
  const [image, setImage] = useState<Media | null>(null);
  const [video, setVideo] = useState<Media | null>(null);
  const [videoMimeType, setVideoMimeType] = useState("video/webm");
  const [recordAttempt, setRecordAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loadingImage, setLoadingImage] = useState(false);
  const objectUrl = useObjectUrl();

  function reset() {
    objectUrl.revoke();
    setMode("image");
    setQuote("");
    setTemplate(DEFAULT_LEARNING_PROGRESS_SHARE_TEMPLATE);
    setShare(null);
    setImage(null);
    setVideo(null);
    setRecordAttempt(0);
    setError(null);
  }

  async function loadImage(imageUrl: string) {
    setLoadingImage(true);
    try {
      const blob = await fetchShareImage(imageUrl);
      setImage({ blob, url: objectUrl.create(blob) });
    } catch (imageError) {
      setError(errorMessage(imageError, "Image could not be generated."));
    } finally {
      setLoadingImage(false);
    }
  }

  const imageMutation = useMutation({
    mutationFn: submitShare,
    onSuccess: async (result) => {
      setShare(result);
      await loadImage(result.imageUrl!);
    },
    onError: (submitError) => {
      setError(errorMessage(submitError, "Could not save your reflection."));
    },
  });

  const videoMutation = useMutation({
    mutationFn: submitShare,
    onSuccess: (result) => {
      setShare(result);
    },
    onError: (submitError) => {
      setError(errorMessage(submitError, "Could not save your video."));
      // Let the learner try recording again.
      objectUrl.revoke();
      setVideo(null);
      setRecordAttempt((value) => value + 1);
    },
  });

  const { error: validationError } = validateLearningProgressQuote(quote);
  const hasQuote = quote.trim().length > 0;

  function generateCard() {
    setError(null);
    imageMutation.mutate({ track, dayNumber, quote: quote.trim(), template, kind: "image" });
  }

  function handleVideoRecorded(blob: Blob, mimeType: string) {
    setVideo({ blob, url: objectUrl.create(blob) });
    setVideoMimeType(mimeType);
    setError(null);
    videoMutation.mutate({ track, dayNumber, kind: "video" });
  }

  const isVideo = share?.kind === "video";
  const media = isVideo ? video : image;
  const downloadName = isVideo ? videoFileName(videoMimeType) : IMAGE_FILE_NAME;
  const message = share ? shareMessage(share, quote) : "";

  async function handleShare() {
    if (!share || !media) return;
    const type = isVideo ? videoMimeType : media.blob.type || "image/png";
    await shareOrDownload({
      file: new File([media.blob], downloadName, { type }),
      text: message,
      url: share.referralUrl,
      downloadHref: media.url,
    });
  }

  return {
    mode,
    setMode,
    quote,
    setQuote,
    template,
    setTemplate,
    share,
    error,
    validationError: hasQuote ? validationError : null,
    canSubmit: hasQuote && !validationError,
    generating: imageMutation.isPending,
    generateCard,
    recordAttempt,
    handleVideoRecorded,
    loadingImage,
    previewUrl: media?.url ?? null,
    canShare: Boolean(media),
    downloadName,
    message,
    handleShare,
    reset,
  };
}
