import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { Input } from "@/components/ui/input";
import { INVALID_INPUT_CLASS, LABEL_CLASS, SELECT_CLASS } from "./field-classes";

export function FieldError({ id, error }: { id: string; error?: string }) {
  return error ? (
    <p id={id} className="font-(family-name:--font-be-vietnam-pro) [font-size:0.75rem] text-[var(--destructive)]">
      {error}
    </p>
  ) : null;
}

export function RequiredMark() {
  return (
    <span aria-hidden="true" className="ml-0.5 text-[var(--destructive)]">
      *
    </span>
  );
}

/** A field label; required fields carry the red asterisk. */
export function FieldLabel({
  htmlFor,
  required = false,
  children,
}: {
  htmlFor: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label htmlFor={htmlFor} className={LABEL_CLASS}>
      {children}
      {required ? <RequiredMark /> : null}
    </label>
  );
}

/** A required text input with its label and its error under it. */
export function TextField({
  id,
  label,
  errorId,
  error,
  value,
  onChange,
  type,
  autoComplete,
  maxLength,
  placeholder,
  className = "grid gap-2",
}: {
  id: string;
  label: string;
  errorId: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete: string;
  maxLength?: number;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <FieldLabel htmlFor={id} required>
        {label}
      </FieldLabel>
      <Input
        id={id}
        name={id}
        type={type}
        autoComplete={autoComplete}
        maxLength={maxLength}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        placeholder={placeholder}
        className={INVALID_INPUT_CLASS}
      />
      <FieldError id={errorId} error={error} />
    </div>
  );
}

/**
 * A native <select> so the field still works on older mobile browsers, where a
 * JS-rendered popup can leave the visitor with no way to pick. Empty, it reads
 * muted; once chosen, its text turns strong and its chevron blue. Renders its
 * own required label so the two stay tied together.
 */
export function NativeSelect({
  id,
  label,
  errorId,
  error,
  value,
  onChange,
  autoComplete,
  placeholder,
  options,
}: {
  id: string;
  label: string;
  errorId: string;
  error?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete?: string;
  placeholder: string;
  options: readonly { value: string; label: string }[];
}) {
  return (
    <>
      <label htmlFor={id} className={LABEL_CLASS}>
        {label}
        <RequiredMark />
      </label>
      <div className="relative">
        <select
            data-select-chevron="external"
          id={id}
          name={id}
          autoComplete={autoComplete}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          className={`${SELECT_CLASS} ${value ? "text-[var(--color-text-strong)]" : "text-[var(--color-text-muted)]"}`}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <ChevronDown className={`pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 ${value ? "text-[var(--color-brand-blue)]" : "text-[var(--color-text-muted)]"}`} aria-hidden="true" />
      </div>
    </>
  );
}
