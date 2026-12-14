"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { saveMeetingAction, saveNoReasonAction, updateMeetingAction } from "@/app/(site)/dashboard/community/_actions/report-answer-actions";
import type { NoPart } from "@/lib/community/meeting-report";
import type { NoReasons } from "@/lib/db/queries/report-answers";
import type { MemberActivity } from "@/lib/db/queries/ministry-activities";

import type { MeetingDraft } from "../answer-sheets";
import { SAVE_FAILED, type DraftMeeting } from "./model";

/**
 * Optimistic answers (Pastor, 21 October): a No or a meeting shows at once and rolls back if the save fails.
 * A preview keeps them on screen and saves nothing.
 */
export function useAnswerSaves({ selected, activities, noReasons, preview, setSaveError }: {
  selected: string; activities: MemberActivity[]; noReasons: NoReasons; preview: boolean; setSaveError: (message: string | null) => void;
}) {
  const router = useRouter();
  const [, startSave] = useTransition();
  const [localNo, setLocalNo] = useState<{ date: string; reasons: Partial<Record<NoPart, string | null>> }>({ date: selected, reasons: {} });
  // Saved meetings arrive with the refreshed page, so the drafts standing in for them
  // belong to the meetings list they were made against and go when it changes.
  const [draftState, setDraftState] = useState<{ source: typeof activities; list: DraftMeeting[] }>({ source: activities, list: [] });
  // A saved meeting reopens with its answers (user, 2 December 2026); the row shows the change at once.
  const [meetingEdits, setMeetingEdits] = useState<Record<number, string>>({});

  const drafts = draftState.source === activities ? draftState.list : [];
  const setDrafts = (update: (list: DraftMeeting[]) => DraftMeeting[]) =>
    setDraftState(state => ({ source: activities, list: update(state.source === activities ? state.list : []) }));
  const reasons = localNo.date === selected ? localNo.reasons : {};
  const reasonOf = (part: NoPart) => part in reasons ? reasons[part] ?? null : noReasons[part] ?? null;

  /** Shows the No at once, saves it, and takes it back with a message if the save fails. */
  const answerNo = (part: NoPart, reason: string) => {
    const before = reasons;
    setLocalNo({ date: selected, reasons: { ...reasons, [part]: reason } });
    setSaveError(null);
    if (preview) return;
    startSave(async () => {
      const result = await saveNoReasonAction({ dateKey: selected, part, reason }).catch(() => ({ ok: false as const, error: SAVE_FAILED }));
      if (!result.ok) { setLocalNo({ date: selected, reasons: before }); setSaveError(result.error); return; }
      router.refresh();
    });
  };

  const addMeeting = (draft: MeetingDraft) => {
    const id = Date.now();
    setDrafts(list => [...list, { ...draft, id }]);
    setSaveError(null);
    if (preview) return;
    startSave(async () => {
      const result = await saveMeetingAction({ dateKey: selected, meeting: draft.meeting }).catch(() => ({ ok: false as const, error: SAVE_FAILED }));
      if (!result.ok) { setDrafts(list => list.filter(row => row.id !== id)); setSaveError(result.error); return; }
      router.refresh();
    });
  };

  const changeMeeting = (activityId: number, draft: MeetingDraft) => {
    setMeetingEdits(edits => ({ ...edits, [activityId]: draft.summary }));
    setSaveError(null);
    if (preview) return;
    startSave(async () => {
      const result = await updateMeetingAction({ dateKey: selected, activityId, meeting: draft.meeting }).catch(() => ({ ok: false as const, error: SAVE_FAILED }));
      setMeetingEdits(edits => { const next = { ...edits }; delete next[activityId]; return next; });
      if (!result.ok) { setSaveError(result.error); return; }
      router.refresh();
    });
  };

  return { reasonOf, answerNo, drafts, addMeeting, meetingEdits, changeMeeting };
}
