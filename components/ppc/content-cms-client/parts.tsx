import { AlertCircle, CheckCircle2, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

import type { FeedbackTone } from "./types";

/** A saved or failed message across the top of a panel. */
export function FeedbackBanner({
  message,
  tone,
  spacing,
}: {
  message: string | null;
  tone: FeedbackTone;
  spacing: "mt-3" | "mb-3";
}) {
  if (!message) return null;

  return (
    <div
      className={cn(
        `${spacing} flex items-center gap-1.5 rounded-sm px-2.5 py-2 text-[11px]`,
        tone === "error"
          ? "border border-red-200 bg-red-50 text-red-700"
          : "border border-zinc-200 bg-zinc-50 text-zinc-600",
      )}
    >
      {tone === "error" ? (
        <AlertCircle className="size-3.5 text-red-500" />
      ) : (
        <CheckCircle2 className="size-3.5 text-zinc-500" />
      )}
      {message}
    </div>
  );
}

/** A small red message inside a form. */
export function InlineError({
  message,
  spacing,
}: {
  message: string | null;
  spacing?: "mb-2";
}) {
  if (!message) return null;

  return (
    <div
      className={`${spacing ? `${spacing} ` : ""}flex items-center gap-1.5 rounded-sm border border-red-200 bg-red-50 px-2 py-1.5 text-[11px] text-red-700`}
    >
      <AlertCircle className="size-3.5" />
      {message}
    </div>
  );
}

/** A plain red box for a create form's error. */
export function FormError({ message }: { message: string | null }) {
  if (!message) return null;

  return (
    <div className="rounded-sm border border-red-200 bg-red-50 px-2.5 py-2 text-[11px] text-red-700">
      {message}
    </div>
  );
}

export function UnsavedBadge({ show }: { show: boolean }) {
  if (!show) return null;

  return (
    <span className="rounded-sm border border-amber-200 bg-amber-50 px-2 py-1 text-[10px] font-medium text-amber-700">
      Unsaved changes
    </span>
  );
}

/** A delete button that asks for confirmation in place before it acts. */
export function DeleteControl({
  label,
  prompt,
  canDelete,
  isConfirming,
  isPending,
  onRequest,
  onConfirm,
  onCancel,
}: {
  label: string;
  prompt: string;
  canDelete: boolean;
  isConfirming: boolean;
  isPending: boolean;
  onRequest: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  if (isConfirming && canDelete) {
    return (
      <div className="grid gap-2 rounded-sm border border-red-200 bg-red-50 p-2">
        <p className="text-red-700">{prompt}</p>
        <div className="flex gap-2">
          <button
            onClick={onConfirm}
            disabled={isPending}
            className="inline-flex h-7 items-center gap-1.5 rounded-sm bg-red-600 px-3 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
          >
            <Trash2 className="size-3" />
            Confirm delete
          </button>
          <button
            onClick={onCancel}
            className="h-7 rounded-sm border border-zinc-200 bg-white px-3 text-xs text-zinc-600 hover:bg-zinc-50"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      onClick={onRequest}
      disabled={isPending || !canDelete}
      className={cn(
        "inline-flex h-8 items-center justify-center gap-1.5 rounded-sm border px-3 text-xs font-medium disabled:opacity-50",
        canDelete
          ? "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
          : "border-zinc-200 bg-zinc-100 text-zinc-400",
      )}
    >
      <Trash2 className="size-3" />
      {label}
    </button>
  );
}
