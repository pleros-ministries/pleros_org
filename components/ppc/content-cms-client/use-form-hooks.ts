"use client";

import { useState } from "react";

import { useUploadThing } from "@/lib/upload/uploadthing-client";
import {
  getLessonAudioAssetLabel,
  getLessonAudioDraftSummary,
  getLevelDeletionState,
  hasLevelDraftChanges,
  resolveManagedLessonAudioDraft,
} from "@/lib/ppc-content-cms";

import {
  getUploadedAssetFromLesson,
  getUploadedAudio,
  IDLE_AUDIO_UPLOAD,
} from "./helpers";
import type {
  AudioUploadState,
  AudioUploadTarget,
  FeedbackTone,
  Lesson,
  Level,
  UploadedLessonAudioAsset,
} from "./types";

/** A message and its tone, shown above a panel. */
export function useFeedback() {
  const [message, setMessage] = useState<string | null>(null);
  const [tone, setTone] = useState<FeedbackTone>("default");

  return {
    message,
    tone,
    show: (nextMessage: string, nextTone: FeedbackTone = "default") => {
      setMessage(nextMessage);
      setTone(nextTone);
    },
    clear: () => {
      setMessage(null);
      setTone("default");
    },
  };
}

export type Feedback = ReturnType<typeof useFeedback>;

/** Keeps a local copy of a prop, replaced whenever the server sends a new one. */
export function useServerCopy<T>(serverValue: T) {
  const [value, setValue] = useState(serverValue);
  const [synced, setSynced] = useState(serverValue);

  // Resync during render rather than in an effect, so the old values never paint.
  if (serverValue !== synced) {
    setSynced(serverValue);
    setValue(serverValue);
  }

  return [value, setValue] as const;
}

/** The text fields of a lesson being created or edited, with its audio. */
export function useLessonFields() {
  const [lessonNumber, setLessonNumber] = useState("1");
  const [title, setTitle] = useState("");
  const [audioUrl, setAudioUrl] = useState("");
  const [uploadedAudio, setUploadedAudio] =
    useState<UploadedLessonAudioAsset | null>(null);
  const [notes, setNotes] = useState("");
  const [responsePrompt, setResponsePrompt] = useState("");
  const [markingGuide, setMarkingGuide] = useState("");

  const audioDraft = resolveManagedLessonAudioDraft({
    manualUrl: audioUrl,
    uploadedAsset: uploadedAudio,
  });

  const fill = (values: {
    lessonNumber: string;
    title: string;
    audioUrl: string;
    uploadedAudio: UploadedLessonAudioAsset | null;
    notes: string;
    responsePrompt: string;
    markingGuide: string;
  }) => {
    setLessonNumber(values.lessonNumber);
    setTitle(values.title);
    setAudioUrl(values.audioUrl);
    setUploadedAudio(values.uploadedAudio);
    setNotes(values.notes);
    setResponsePrompt(values.responsePrompt);
    setMarkingGuide(values.markingGuide);
  };

  return {
    lessonNumber,
    setLessonNumber,
    title,
    setTitle,
    audioUrl,
    uploadedAudio,
    notes,
    setNotes,
    responsePrompt,
    setResponsePrompt,
    markingGuide,
    setMarkingGuide,
    audioDraft,
    audioLabel:
      audioDraft.audioFileName || getLessonAudioAssetLabel(audioDraft.audioUrl),
    audioSummary: getLessonAudioDraftSummary(audioDraft),
    load: (lesson: Lesson) =>
      fill({
        lessonNumber: String(lesson.lessonNumber),
        title: lesson.title,
        audioUrl: lesson.audioUrl ?? "",
        uploadedAudio: getUploadedAssetFromLesson(lesson),
        notes: lesson.notesContent ?? "",
        responsePrompt: lesson.responsePrompt ?? "",
        markingGuide: lesson.responseMarkingGuide ?? "",
      }),
    clear: () =>
      fill({
        lessonNumber: "1",
        title: "",
        audioUrl: "",
        uploadedAudio: null,
        notes: "",
        responsePrompt: "",
        markingGuide: "",
      }),
    changeAudioUrl: (nextValue: string) => {
      setAudioUrl(nextValue);
      if ((uploadedAudio?.url ?? "") !== nextValue.trim()) {
        setUploadedAudio(null);
      }
    },
    attachAudio: (url: string, asset: UploadedLessonAudioAsset | null) => {
      setAudioUrl(url);
      setUploadedAudio(asset);
    },
  };
}

export type LessonFields = ReturnType<typeof useLessonFields>;

/** Uploads lesson audio through UploadThing and tracks which form it is for. */
export function useAudioUpload() {
  const [state, setState] = useState<AudioUploadState>(IDLE_AUDIO_UPLOAD);
  const { startUpload, isUploading } = useUploadThing("audioUploader", {
    onUploadProgress: (progress) => {
      setState((current) =>
        current.target ? { ...current, progress } : current,
      );
    },
  });

  const upload = async (
    target: AudioUploadTarget,
    file: File | null,
    fields: LessonFields,
  ) => {
    if (!file) return;

    setState({ ...IDLE_AUDIO_UPLOAD, target, fileName: file.name });

    try {
      const uploaded = getUploadedAudio(await startUpload([file]), file);
      if (!uploaded) {
        throw new Error("Upload finished without a file URL.");
      }

      fields.attachAudio(uploaded.url, uploaded.asset);
      setState({
        target,
        fileName: file.name,
        progress: 100,
        error: null,
        success: "Audio uploaded. Save the lesson to keep this file.",
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Audio upload failed.";
      setState({ ...IDLE_AUDIO_UPLOAD, target, fileName: file.name, error: message });
    }
  };

  return {
    state,
    isUploading,
    isUploadingFor: (target: AudioUploadTarget) =>
      isUploading && state.target === target,
    upload,
    reset: () => setState(IDLE_AUDIO_UPLOAD),
  };
}

export type AudioUpload = ReturnType<typeof useAudioUpload>;

/** The chosen level's edit form, reloaded whenever that level changes. */
export function useLevelForm(activeLevel: Level | undefined) {
  const [title, setTitle] = useState(activeLevel?.title ?? "");
  const [description, setDescription] = useState(
    activeLevel?.description ?? "",
  );
  const [sortOrder, setSortOrder] = useState(
    String(activeLevel?.sortOrder ?? 1),
  );
  const [deleteConfirmId, setDeleteConfirmId] = useState<number | null>(null);
  const [syncedLevel, setSyncedLevel] = useState<Level | undefined | null>(
    null,
  );

  if (activeLevel !== syncedLevel) {
    setSyncedLevel(activeLevel);
    if (activeLevel) {
      setTitle(activeLevel.title);
      setDescription(activeLevel.description ?? "");
      setSortOrder(String(activeLevel.sortOrder));
      setDeleteConfirmId(null);
    }
  }

  return {
    title,
    setTitle,
    description,
    setDescription,
    sortOrder,
    setSortOrder,
    deleteConfirmId,
    setDeleteConfirmId,
    hasChanges: activeLevel
      ? hasLevelDraftChanges(activeLevel, {
          sortOrder: Number.parseInt(sortOrder, 10),
          title,
          description,
        })
      : false,
    deletionState: activeLevel
      ? getLevelDeletionState(activeLevel.totalLessons)
      : null,
  };
}

export type LevelForm = ReturnType<typeof useLevelForm>;
