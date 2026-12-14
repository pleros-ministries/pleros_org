import { Loader2 } from "lucide-react";

import { DialogFooter } from "@/components/ui/dialog";
import {
  LEARNING_PROGRESS_SHARE_TEMPLATES,
  MAX_LEARNING_PROGRESS_CHARS,
  MAX_LEARNING_PROGRESS_WORDS,
  countWords,
  type LearningProgressShareTemplate,
} from "@/lib/sogp/learning-progress-share";

import { ErrorAlert } from "./parts";

type TemplateOption = (typeof LEARNING_PROGRESS_SHARE_TEMPLATES)[number];

function TemplateSwatch({ option }: { option: TemplateOption }) {
  return (
    <span
      className="grid aspect-square w-full place-items-end rounded-[calc(var(--radius-sm)-4px)] p-2"
      style={{ backgroundColor: option.background }}
    >
      <span
        className="h-2/5 w-full rounded-[3px]"
        style={{
          backgroundColor: option.id === "light-card" ? "#ffffff" : "transparent",
          border: option.id === "dark-card" ? "2px solid #ffffff" : undefined,
        }}
      />
    </span>
  );
}

function TemplatePicker({
  template,
  onChange,
}: {
  template: LearningProgressShareTemplate;
  onChange: (template: LearningProgressShareTemplate) => void;
}) {
  return (
    <div className="grid gap-2">
      <span className="text-[12.5px] font-medium text-[var(--color-text-muted)]">
        Choose a design
      </span>
      <div className="grid grid-cols-3 gap-2">
        {LEARNING_PROGRESS_SHARE_TEMPLATES.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            aria-pressed={template === option.id}
            className={`grid gap-1.5 rounded-[var(--radius-sm)] p-1.5 outline-none ${
              template === option.id
                ? "ring-2 ring-[var(--color-brand-blue)] ring-offset-2"
                : "ring-1 ring-[var(--color-line)]"
            }`}
          >
            <TemplateSwatch option={option} />
            <span className="text-[11.5px] font-medium text-[var(--color-text-strong)]">
              {option.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

function QuoteField({ quote, onChange }: { quote: string; onChange: (quote: string) => void }) {
  const words = countWords(quote);
  const overLimit = quote.length > MAX_LEARNING_PROGRESS_CHARS || words > MAX_LEARNING_PROGRESS_WORDS;
  return (
    <label className="grid gap-2 text-sm">
      <textarea
        value={quote}
        onChange={(event) => onChange(event.target.value)}
        rows={3}
        placeholder="Sum up today's lesson in one sentence…"
        className="w-full resize-y rounded-[var(--radius-sm)] border border-[var(--color-line-strong)] p-3 text-[16px] leading-[1.5] outline-none placeholder:text-[14px] focus-visible:border-[var(--color-brand-blue)]"
      />
      <span
        className={`justify-self-end text-xs ${overLimit ? "text-red-600" : "text-[var(--color-text-muted)]"}`}
      >
        {quote.length} / {MAX_LEARNING_PROGRESS_CHARS} characters ·{" "}
        {words} / {MAX_LEARNING_PROGRESS_WORDS} words
      </span>
    </label>
  );
}

/** Pick a design, write the reflection, and generate the card. */
export function ReflectionForm({
  template,
  onTemplateChange,
  quote,
  onQuoteChange,
  validationError,
  error,
  canSubmit,
  generating,
  onGenerate,
}: {
  template: LearningProgressShareTemplate;
  onTemplateChange: (template: LearningProgressShareTemplate) => void;
  quote: string;
  onQuoteChange: (quote: string) => void;
  validationError: string | null;
  error: string | null;
  canSubmit: boolean;
  generating: boolean;
  onGenerate: () => void;
}) {
  return (
    <>
      <TemplatePicker template={template} onChange={onTemplateChange} />
      <QuoteField quote={quote} onChange={onQuoteChange} />
      <ErrorAlert message={validationError} />
      <ErrorAlert message={error} />
      <DialogFooter>
        <button
          type="button"
          disabled={!canSubmit || generating}
          onClick={onGenerate}
          className="inline-flex h-8 items-center justify-center gap-2 rounded-[10px] bg-[var(--color-brand-blue)] px-3.5 text-[13px] font-medium text-white disabled:opacity-50"
        >
          {generating ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Generating…
            </>
          ) : (
            "Generate my card"
          )}
        </button>
      </DialogFooter>
    </>
  );
}
