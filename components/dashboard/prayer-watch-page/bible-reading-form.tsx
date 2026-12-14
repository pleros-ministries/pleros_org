"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { BIBLE_BOOKS } from "@/lib/bible-reading";

import type { BibleReadingDraft } from "./use-bible-reading-draft";

function SaveBibleReadingButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" variant="primary" disabled={pending}>
      {pending ? "Saving..." : "Save Bible reading"}
    </Button>
  );
}

function BibleReadingProjectionFootnote({
  text,
}: {
  text: string | null;
}) {
  return (
    <p className="border-t border-(--color-line) pt-3 text-[12px] leading-[1.45] text-[var(--color-text-muted)]">
      {text ?? "Log your Bible reading to see your projected completion date."}
    </p>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="grid gap-1.5">
      <span className="text-[13px] font-medium text-(--color-text-strong)">
        {label}
      </span>
      {children}
    </label>
  );
}

export function BibleReadingForm({
  dateKey,
  draft,
  formAction,
  error,
}: {
  dateKey: string;
  draft: BibleReadingDraft;
  formAction: (formData: FormData) => void;
  error: string | null;
}) {
  return (
    <form action={formAction} className="grid gap-4">
      <input type="hidden" name="date" value={dateKey} />
      <Field label="Chapters read">
        <Input
          name="chaptersRead"
          type="number"
          min={1}
          max={150}
          value={draft.chaptersRead}
          onChange={(event) => draft.setChaptersRead(event.target.value)}
        />
      </Field>

      <Field label="Current book">
        <select
          name="currentBook"
          value={draft.currentBook}
          onChange={(event) => draft.chooseBook(event.target.value)}
          className="h-10 rounded-[var(--radius-sm)] border border-[var(--color-line)] bg-white px-3 text-[14px] text-(--color-text-strong) outline-none transition-colors focus:border-[var(--color-brand-blue)]"
        >
          {BIBLE_BOOKS.map((book) => (
            <option key={book.name} value={book.name}>
              {book.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Current chapter">
        <Input
          name="currentChapter"
          type="number"
          min={1}
          max={draft.maxChapter}
          value={draft.currentChapter}
          onChange={(event) => draft.setCurrentChapter(event.target.value)}
        />
      </Field>

      <BibleReadingProjectionFootnote text={draft.footnote} />

      <DialogFooter>
        <SaveBibleReadingButton />
      </DialogFooter>
      {error ? (
        <p className="text-[0.75rem] text-[var(--destructive)]">
          {error}
        </p>
      ) : null}
    </form>
  );
}
