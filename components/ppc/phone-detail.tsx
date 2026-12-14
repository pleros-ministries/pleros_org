"use client";

import { useState } from "react";
import { ChevronLeft } from "lucide-react";

/**
 * List and detail side by side from `lg`; below it, one at a time (14 December 2026: on a phone the review
 * queue's detail sat under 1,339 cards). Tapping an item shows its detail; Back returns to the list. The
 * first item chosen automatically never hides the list.
 */
export function usePhoneDetail() {
  const [open, setOpen] = useState(false);
  return {
    open,
    show() {
      setOpen(true);
      window.scrollTo({ top: 0 });
    },
    back() {
      setOpen(false);
    },
    listClass: open ? "hidden lg:grid" : "",
    detailClass: open ? "" : "hidden lg:block",
  };
}

export function PhoneBack({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <button
      type="button"
      onClick={onBack}
      className="mb-2 inline-flex min-h-9 items-center gap-1 text-xs font-medium text-zinc-600 hover:text-zinc-900 lg:hidden"
    >
      <ChevronLeft className="size-3.5" aria-hidden="true" />
      {label}
    </button>
  );
}
