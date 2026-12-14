"use client";

import { useState } from "react";

import { buildBibleReadingProjection, getBibleBook } from "@/lib/bible-reading";

import type { BibleReadingLog } from "./helpers";

/** The Bible reading fields for the day that's open, and the projection they give. */
export function useBibleReadingDraft(
  bibleReadingLogs: BibleReadingLog[],
  initialDateKey: string | null,
  selectedDateKey: string | null,
) {
  const initialReading = bibleReadingLogs.find((log) => log.dateKey === initialDateKey);
  const [chaptersRead, setChaptersRead] = useState(String(initialReading?.chaptersRead ?? 1));
  const [currentBook, setCurrentBook] = useState(initialReading?.currentBook ?? "Matthew");
  const [currentChapter, setCurrentChapter] = useState(String(initialReading?.currentChapter ?? 1));
  const selectedBook = getBibleBook(currentBook);

  const projectionLogs = selectedDateKey
    ? [
        ...bibleReadingLogs.filter((log) => log.dateKey !== selectedDateKey),
        {
          dateKey: selectedDateKey,
          chaptersRead: Number(chaptersRead) || 0,
        },
      ]
    : bibleReadingLogs;
  const projection =
    selectedDateKey && selectedBook
      ? buildBibleReadingProjection({
          asOfDateKey: selectedDateKey,
          currentBook,
          currentChapter: Number(currentChapter) || 1,
          logs: projectionLogs,
        })
      : null;

  function resetFor(dateKey: string) {
    const readingLog = bibleReadingLogs.find((log) => log.dateKey === dateKey);
    setChaptersRead(`${readingLog?.chaptersRead ?? 1}`);
    setCurrentBook(readingLog?.currentBook ?? "Matthew");
    setCurrentChapter(`${readingLog?.currentChapter ?? 1}`);
  }

  function chooseBook(book: string) {
    setCurrentBook(book);
    setCurrentChapter("1");
  }

  return {
    chaptersRead,
    setChaptersRead,
    currentBook,
    chooseBook,
    currentChapter,
    setCurrentChapter,
    maxChapter: selectedBook?.chapters ?? 150,
    footnote: projection?.footnote ?? null,
    resetFor,
  };
}

export type BibleReadingDraft = ReturnType<typeof useBibleReadingDraft>;
