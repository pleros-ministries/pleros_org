"use client";

import { useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";

import { LessonAudioControls } from "@/components/media/lesson-audio-controls";
import { parseLessonPosition, rawLessonPosition, saveLessonPosition } from "@/lib/sogp/lesson-position";
import { ShareLearningProgressDialog } from "./share-learning-progress-dialog";

export function SogpAudioPlayer({
  dayNumber,
  src,
  listened,
  onFirstListen,
  autoPlay = false,
}: {
  dayNumber: number;
  src: string;
  listened: boolean;
  /** The first time the teaching passes 90%: the page asks its question, then opens sharing. */
  onFirstListen?: (openShare: () => void) => void;
  /** Opened from a play button, so it starts itself. */
  autoPlay?: boolean;
}) {
  const notified = useRef(listened);
  const wasAlreadyListened = useRef(listened);
  const [shareOpen, setShareOpen] = useState(false);
  // Where they stopped on this device, so play carries on from there (user, 27 December 2026).
  const [resumeAt] = useState(() => parseLessonPosition(rawLessonPosition(src))?.seconds ?? 0);
  const length = useRef(0), savedAt = useRef(resumeAt);
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/sogp/course/day/${dayNumber}/progress`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signal: "audio" }),
      });
      if (!response.ok) throw new Error("Audio progress could not be saved");
    },
    async onSuccess() {
      if (!wasAlreadyListened.current) {
        if (onFirstListen) onFirstListen(() => setShareOpen(true));
        else setShareOpen(true);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["sogp", "day", dayNumber] }),
        queryClient.invalidateQueries({ queryKey: ["sogp", "dashboard"] }),
      ]);
    },
  });

  return (
    <div className="min-w-0 rounded-[12px] bg-[var(--color-brand-sky-soft)] p-3 min-[360px]:p-3.5 sm:p-4">
      <LessonAudioControls key={`${dayNumber}:${src}`} src={src} autoPlay={autoPlay} initialPositionSeconds={resumeAt} onSavePosition={seconds => saveLessonPosition(src, seconds, length.current)} onProgress={(seconds, duration) => {
        length.current = duration;
        if (Math.abs(seconds - savedAt.current) >= 5) { savedAt.current = seconds; saveLessonPosition(src, seconds, duration); }
        if (!notified.current && Number.isFinite(duration) && duration > 0 && seconds / duration >= 0.9) {
          notified.current = true;
          mutation.mutate();
        }
      }} />
      {mutation.isError ? <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><p role="alert" className="text-(--destructive)">Listening progress could not be saved.</p><button type="button" disabled={mutation.isPending} onClick={() => mutation.mutate()} className="font-medium text-(--color-brand-blue) underline">Retry saving</button></div> : null}
      <ShareLearningProgressDialog
        open={shareOpen}
        onOpenChange={setShareOpen}
        track="sogp"
        dayNumber={dayNumber}
      />
    </div>
  );
}
