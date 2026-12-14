"use client";

import { fullnessLabel, type FullnessMembership } from "@/lib/sogp/fullness";

export function FullnessTag({ value }: { value: FullnessMembership | null }) {
  if (!value) return null;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[0.65rem] font-semibold ${
        value === "fullness"
          ? "border-sky-200 bg-sky-50 text-[var(--color-brand-blue)]"
          : "border-zinc-200 bg-white text-zinc-600"
      }`}
    >
      {fullnessLabel(value)}
    </span>
  );
}

export function FullnessSelect({
  value,
  disabled,
  onChange,
  label,
}: {
  value: FullnessMembership | null;
  disabled?: boolean;
  onChange: (value: FullnessMembership | null) => void;
  label: string;
}) {
  return (
    <select
      aria-label={label}
      value={value ?? ""}
      disabled={disabled}
      onChange={(event) => onChange((event.target.value || null) as FullnessMembership | null)}
      className={`h-8 rounded-sm border border-zinc-200 bg-white px-2 text-xs disabled:opacity-60 ${
        value ? "text-zinc-800" : "text-zinc-400"
      }`}
    >
      <option value="">Not set</option>
      <option value="fullness">Fullness</option>
      <option value="non_fullness">Non-Fullness</option>
    </select>
  );
}
