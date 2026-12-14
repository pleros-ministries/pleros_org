import { Loader2 } from "lucide-react";

import type { ShareMode } from "./share";

export function ErrorAlert({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-red-700">
      {message}
    </p>
  );
}

export function PreviewSpinner({ aspect }: { aspect: string }) {
  return (
    <div className={`grid ${aspect} place-items-center`}>
      <Loader2 className="size-6 animate-spin text-[var(--color-brand-blue)]" />
    </div>
  );
}

const MODES: Array<{ mode: ShareMode; label: string }> = [
  { mode: "image", label: "Write a reflection" },
  { mode: "video", label: "Record a video" },
];

/** The segmented reflection-or-video toggle. */
export function ShareModeToggle({
  mode,
  onChange,
}: {
  mode: ShareMode;
  onChange: (mode: ShareMode) => void;
}) {
  return (
    <div className="grid grid-cols-2 rounded-[10px] bg-[#eceef2] p-[3px]" role="group" aria-label="How to share">
      {MODES.map((option) => (
        <button
          key={option.mode}
          type="button"
          onClick={() => onChange(option.mode)}
          aria-pressed={mode === option.mode}
          className={`h-8 rounded-[8px] px-3 text-[13px] font-medium transition-colors ${
            mode === option.mode
              ? "bg-white text-[var(--color-text-strong)] shadow-[0_1px_2px_rgb(15_23_40/0.1)]"
              : "text-[var(--color-text-muted)]"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
