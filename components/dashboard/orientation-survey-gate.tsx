"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { useSignupWrites } from "@/components/sogp/signup-writes";

import { AFTER_ORIENTATION_HREF, OrientationSurveyView, REQUIRED_ORIENTATION_REASONS as REQUIRED_REASON_COUNT } from "./shared/orientation-survey";

export function OrientationSurveyGate({
  initialCompleted,
}: {
  initialCompleted: boolean;
}) {
  const router = useRouter();
  const { send, go, sample } = useSignupWrites();
  const [completed, setCompleted] = useState(initialCompleted);
  const [reasons, setReasons] = useState<string[]>(sample?.reasons ?? []);
  const [question, setQuestion] = useState(sample?.question ?? "");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function toggleReason(value: string) {
    setReasons((current) => {
      if (current.includes(value)) {
        return current.filter((item) => item !== value);
      }
      if (current.length >= REQUIRED_REASON_COUNT) return current;
      return [...current, value];
    });
  }

  async function handleSubmit() {
    if (
      reasons.length !== REQUIRED_REASON_COUNT ||
      !question.trim() ||
      submitting
    )
      return;
    setSubmitting(true);
    setError(null);
    try {
      const response = await send("/api/sogp/orientation-survey", { reasons, question });
      const payload = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;
      if (!response.ok) {
        throw new Error(payload?.error ?? "Could not save your answers.");
      }
      if (go) return go(AFTER_ORIENTATION_HREF);
      setCompleted(true);
      router.push(AFTER_ORIENTATION_HREF);
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not save your answers.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return <OrientationSurveyView completed={completed} reasons={reasons} question={question} submitting={submitting} error={error} onToggle={toggleReason} onQuestionChange={setQuestion} onSubmit={handleSubmit} />;
}
