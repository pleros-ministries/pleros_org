import { FieldError, RequiredMark } from "./field-parts";

/** A required question with two answers side by side, as tappable radio boxes. */
export function TwoChoiceField<Value extends string>({
  name,
  question,
  options,
  errorId,
  value,
  error,
  onChange,
}: {
  name: string;
  question: string;
  options: readonly { value: Value; id: string; label: string }[];
  errorId: string;
  value: "" | Value;
  error?: string;
  onChange: (value: Value) => void;
}) {
  const describedBy = error ? errorId : undefined;
  return (
    <fieldset
      className="grid gap-3"
      aria-invalid={Boolean(error)}
      aria-describedby={describedBy}
    >
      <legend className="font-(family-name:--font-be-vietnam-pro) [font-size:0.8125rem] font-medium leading-[1.45] text-[var(--color-text-strong)]">
        {question}<RequiredMark />
      </legend>
      <div className="grid grid-cols-2 gap-3">
        {options.map((option) => (
          <label
            key={option.value}
            htmlFor={option.id}
            className="flex min-h-11 cursor-pointer items-center gap-3 rounded-[var(--radius-sm)] border border-[var(--color-line-strong)] bg-white px-4 [font-size:0.875rem] font-medium text-[var(--color-text-strong)] transition-colors duration-150 has-[:checked]:border-[var(--color-brand-blue)] has-[:checked]:bg-[var(--color-brand-sky-soft)] has-[:focus-visible]:ring-4 has-[:focus-visible]:ring-[var(--color-focus)]"
          >
            <input
              id={option.id}
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
              required
              aria-invalid={Boolean(error)}
              aria-describedby={describedBy}
              className="size-4 shrink-0 accent-[var(--color-brand-blue)]"
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
      <FieldError id={errorId} error={error} />
    </fieldset>
  );
}
