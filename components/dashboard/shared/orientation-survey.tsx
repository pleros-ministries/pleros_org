import Link from "next/link";

import { SOGP_ORIENTATION_REASONS } from "@/lib/sogp/orientation-survey";
import { buttonPrimary, focusRing } from "./ui";

export const REQUIRED_ORIENTATION_REASONS = 3;

/** Once the questions are answered: getting the app. */
export const AFTER_ORIENTATION_HREF = "/dashboard/welcomepack/setup";

/** Pure form presentation; callers own persistence and completion. */
export function OrientationSurveyView({ completed, reasons, question, submitting = false, error, onToggle, onQuestionChange, onSubmit }: {
  completed: boolean; reasons: string[]; question: string; submitting?: boolean; error?: string | null;
  onToggle: (value: string) => void; onQuestionChange: (value: string) => void;
  onSubmit: () => void;
}) {
  if (completed) return <div className="grid min-w-0 gap-3">
    <p className="text-[13px] leading-relaxed text-(--color-text-muted)">Thank you, your answers are saved.</p>
    <Link href={AFTER_ORIENTATION_HREF} className={`${buttonPrimary} w-fit`}>Continue</Link>
  </div>;
  return <form className="grid min-w-0 gap-4" onSubmit={(event) => { event.preventDefault(); onSubmit(); }}>
    <fieldset className="grid gap-2">
      <legend className="mb-3 text-[13px] font-medium text-(--color-text-strong)">Choose your top {REQUIRED_ORIENTATION_REASONS} reasons for joining SOGP *</legend>
      {SOGP_ORIENTATION_REASONS.map(reason => {
        const checked = reasons.includes(reason.value);
        const disabled = submitting || (!checked && reasons.length >= REQUIRED_ORIENTATION_REASONS);
        return <label key={reason.value} className={`flex items-start gap-3 rounded-lg border border-(--color-line) p-3 text-[13px] leading-relaxed ${checked ? "bg-(--color-brand-sky-soft)" : "bg-white"} ${disabled ? "opacity-50" : "cursor-pointer"}`}>
          <input type="checkbox" checked={checked} disabled={disabled} onChange={() => onToggle(reason.value)} className="mt-0.5 size-4 shrink-0 accent-(--color-brand-blue)" />
          <span>{reason.label}</span>
        </label>;
      })}
    </fieldset>
    <label className="grid gap-2 text-[13px] font-medium text-(--color-text-strong)">What questions would you like us to answer privately? *
      <textarea required value={question} disabled={submitting} onChange={event => onQuestionChange(event.target.value)} rows={4} maxLength={2000} placeholder="If you have no question, write Nil" className={`w-full resize-y rounded-lg border border-(--color-line-strong) bg-white p-3 text-[16px] font-normal text-(--color-text-strong) placeholder:text-(--color-text-muted) ${focusRing}`} />
    </label>
    {error ? <p role="alert" className="text-[13px] text-(--destructive)">{error}</p> : null}
    <div className="flex flex-wrap items-center gap-3">
      <button type="submit" disabled={reasons.length !== REQUIRED_ORIENTATION_REASONS || !question.trim() || submitting} className={buttonPrimary}>{submitting ? "Saving…" : "Continue"}</button>
      <span className="text-[12px] text-(--color-text-muted)">{reasons.length} / {REQUIRED_ORIENTATION_REASONS} selected</span>
    </div>
  </form>;
}
