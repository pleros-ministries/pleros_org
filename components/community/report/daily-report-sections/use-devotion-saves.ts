"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { logPlanReadingAction } from "@/app/(site)/dashboard/community/_actions/report-popup-actions";
import { markTeachingHeardAction } from "@/app/(site)/dashboard/library/_actions/library-actions";
import { SAVE_FAILED, type DevotionOverride, type DevotionPatch, type Lesson, type OptimisticSave } from "./model";

/**
 * Optimistic devotion (user request, 20 October): what was just saved shows at once, for this day only,
 * and goes back with a message if the save fails. Hearing the word is ticked the same way, as on Home.
 */
export function useDevotionSaves({ selected, lesson, preview, setSaveError }: {
  selected: string; lesson: Lesson | null; preview: boolean; setSaveError: (message: string | null) => void;
}) {
  const router = useRouter();
  const [override, setOverride] = useState<DevotionOverride>({ date: selected });
  const [heardNow, setHeardNow] = useState<{ date: string; lessonId: number; value: boolean } | null>(null);
  const [, startSave] = useTransition();
  const shown = override.date === selected ? override : { date: selected };

  /** Shows the patch on this day's rows without saving (the pop-ups and watches save themselves). */
  const patchShown = (patch: DevotionPatch) => setOverride({ ...shown, ...patch, date: selected });

  /** Shows the patch now, saves in the background, and puts the row back if the save fails. */
  const optimisticSave: OptimisticSave = (patch, action) => {
    const before = shown;
    patchShown(patch);
    setSaveError(null);
    startSave(async () => {
      const result = await action().catch(() => ({ ok: false, error: SAVE_FAILED }));
      if (!result.ok) { setOverride(before); setSaveError(result.error ?? SAVE_FAILED); return; }
      router.refresh();
    });
  };

  const ticked = heardNow?.date === selected && heardNow.lessonId === lesson?.lessonId ? heardNow : null;
  const heard = ticked ? ticked.value : Boolean(lesson?.heard);
  // What counts for the day: a teaching heard on an earlier day doesn't, unless it's ticked afresh.
  const heardCounts = heard && (Boolean(ticked) || !lesson?.heardEarlier);
  const markHeard = (value: boolean) => {
    if (!lesson) return;
    const before = heardNow;
    setHeardNow({ date: selected, lessonId: lesson.lessonId, value });
    setSaveError(null);
    if (preview) return;
    void markTeachingHeardAction({ lessonId: lesson.lessonId, heard: value }).catch(() => ({ ok: false as const, error: "Couldn’t save that. Check your connection and try again." })).then(result => {
      if (result.ok) router.refresh();
      else { setHeardNow(before); setSaveError(result.error); }
    });
  };

  /** Today's planned reading, logged in one tap as on Home. */
  const readPlanned = (label: string | undefined) => optimisticSave({ bible: `Read ${label ?? ""}`.trim() }, () => preview ? Promise.resolve({ ok: true }) : logPlanReadingAction({ dateKey: selected }));

  return { shown, patchShown, optimisticSave, readPlanned, heard, heardCounts, markHeard };
}
