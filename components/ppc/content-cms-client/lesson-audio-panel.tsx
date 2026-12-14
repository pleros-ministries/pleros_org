"use client";

import { useRef } from "react";
import {
  CheckCircle2,
  Link2,
  LoaderCircle,
  Upload,
  X,
} from "lucide-react";

import { InlineError } from "./parts";
import type { AudioUpload, LessonFields } from "./use-form-hooks";
import type { AudioUploadTarget } from "./types";

// The create form sits on grey, so its boxes are white on grey; the edit
// form is the other way round.
const PANEL_STYLES = {
  create: {
    panel: "grid gap-2 rounded-sm border border-zinc-200 bg-white p-2",
    description: "Upload an audio file or keep using an external URL.",
    uploadHover: "hover:bg-zinc-50",
    inset: "bg-zinc-50",
  },
  edit: {
    panel: "grid gap-2 rounded-sm border border-zinc-200 bg-zinc-50 p-2",
    description: "Upload a replacement file or keep an external URL.",
    uploadHover: "hover:bg-zinc-100",
    inset: "bg-white",
  },
} as const;

/** Upload, progress and the attached file for a lesson's audio. */
export function LessonAudioPanel({
  target,
  fields,
  audio,
  onUpload,
  onClear,
}: {
  target: AudioUploadTarget;
  fields: LessonFields;
  audio: AudioUpload;
  onUpload: (file: File | null) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const styles = PANEL_STYLES[target];
  const isUploadingHere = audio.isUploadingFor(target);
  const uploadState = audio.state.target === target ? audio.state : null;

  return (
    <div className={styles.panel}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-wider text-zinc-400">
            Lesson audio
          </p>
          <p className="mt-1 text-[11px] text-zinc-500">{styles.description}</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          className="hidden"
          onChange={(event) => {
            onUpload(event.target.files?.[0] ?? null);
            event.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={audio.isUploading}
          className={`inline-flex h-7 items-center gap-1.5 rounded-sm border border-zinc-200 bg-white px-2.5 text-[11px] font-medium text-zinc-700 ${styles.uploadHover} disabled:opacity-50`}
        >
          {isUploadingHere ? (
            <LoaderCircle className="size-3 animate-spin" />
          ) : (
            <Upload className="size-3" />
          )}
          {isUploadingHere ? "Uploading..." : "Upload audio"}
        </button>
      </div>

      <InlineError message={uploadState?.error ?? null} />

      {uploadState?.success ? (
        <div
          className={`flex items-center gap-1.5 rounded-sm border border-zinc-200 ${styles.inset} px-2 py-1.5 text-[11px] text-zinc-600`}
        >
          <CheckCircle2 className="size-3.5 text-zinc-500" />
          {uploadState.success}
        </div>
      ) : null}

      {isUploadingHere ? (
        <div className="text-[11px] text-zinc-500">
          Uploading {audio.state.fileName} ({audio.state.progress}
          %)
        </div>
      ) : null}

      {fields.audioDraft.audioUrl ? (
        <AttachedAudio
          url={fields.audioDraft.audioUrl}
          label={fields.audioLabel}
          summary={fields.audioSummary}
          insetClassName={styles.inset}
          onClear={onClear}
        />
      ) : null}
    </div>
  );
}

function AttachedAudio({
  url,
  label,
  summary,
  insetClassName,
  onClear,
}: {
  url: string;
  label: string | null;
  summary: LessonFields["audioSummary"];
  insetClassName: string;
  onClear: () => void;
}) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 rounded-sm border border-zinc-200 ${insetClassName} px-2 py-1.5`}
    >
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-zinc-700">
          {label ?? "Lesson audio attached"}
        </p>
        <p className="text-[10px] text-zinc-400">
          {summary?.source ?? "External URL"}
        </p>
        {summary?.meta ? (
          <p className="text-[10px] text-zinc-400">{summary.meta}</p>
        ) : null}
      </div>
      <div className="flex items-center gap-1.5">
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-6 items-center gap-1 rounded-sm border border-zinc-200 bg-white px-2 text-[10px] text-zinc-600 hover:bg-zinc-100"
        >
          <Link2 className="size-3" />
          Open
        </a>
        <button
          type="button"
          onClick={onClear}
          className="inline-flex h-6 items-center gap-1 rounded-sm border border-zinc-200 bg-white px-2 text-[10px] text-zinc-600 hover:bg-zinc-100"
        >
          <X className="size-3" />
          Remove
        </button>
      </div>
    </div>
  );
}
