"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { getDayDevotionAction } from "@/app/_actions/day-devotion-actions";
import { BibleFreeSheet, BiblePlanSheet, BibleTodaySheet, PrayerWatchSheet } from "@/components/community/report/devotion-sheets";
import type { DayDevotion } from "@/lib/dashboard/day-devotion";

export type DayReportKind = "prayer" | "bible";

/** How a report from a sheet stands, for a page that shows it at once (optimistic). */
export type DayReportState = { kind: DayReportKind; dateKey: string } & ({ state: "saving" | "saved" | "cleared" } | { state: "failed"; error: string });

/**
 * Report Prayer Watch or Bible reading from Home without leaving it (user,
 * 2 December 2026): the same sheets My reports uses. Today's data comes with
 * Home and another day's loads as soon as it's tapped, so a sheet opens at once.
 * Each sheet saves on its own and refreshes Home; a reopened sheet never waits.
 */
export function useDayReportSheet(initial: Record<string, DayDevotion> = {}, onReport?: (report: DayReportState) => void) {
  const router = useRouter();
  const cache = useRef<Record<string, DayDevotion>>({ ...initial });
  const inflight = useRef<Record<string, Promise<DayDevotion | null>>>({});
  const [open, setOpen] = useState<{ kind: DayReportKind; dateKey: string; data: DayDevotion; planning?: boolean } | null>(null);
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  function prefetch(dateKey: string) {
    if (cache.current[dateKey] || dateKey in inflight.current) return inflight.current[dateKey] ?? Promise.resolve(cache.current[dateKey] ?? null);
    const read = getDayDevotionAction(dateKey).catch(() => null).then(data => {
      if (data) cache.current[dateKey] = data;
      delete inflight.current[dateKey];
      return data;
    });
    inflight.current[dateKey] = read;
    return read;
  }

  async function start(kind: DayReportKind, dateKey: string) {
    setError(null);
    const ready = cache.current[dateKey];
    if (ready) { setOpen({ kind, dateKey, data: ready }); return; }
    setLoading(`${kind}-${dateKey}`);
    const data = await prefetch(dateKey);
    setLoading(null);
    if (!data) { setError("Couldn’t open that. Check your connection and try again."); return; }
    setOpen({ kind, dateKey, data });
  }

  // Home's fresh data for a day (after a save refreshes it) replaces what's held.
  useEffect(() => { Object.assign(cache.current, initial); }, [initial]);
  // Closing keeps the day so the next tap opens at once, and re-reads it quietly
  // behind the scenes in case the sheet just saved something.
  const close = () => {
    if (open) {
      const dateKey = open.dateKey;
      void getDayDevotionAction(dateKey).catch(() => null).then(data => { if (data) cache.current[dateKey] = data; });
    }
    setOpen(null);
  };
  let sheet = null;
  if (open?.kind === "prayer") {
    const dateKey = open.dateKey;
    // Each watch saves as it's tapped; the page shows it at once.
    sheet = <PrayerWatchSheet dateKey={dateKey} attended={open.data.prayerWatch} times={open.data.prayerTimes} onClose={close}
      onChange={onReport ? (sessions, times) => onReport({ kind: "prayer", dateKey, state: sessions.length || times.length ? "saved" : "cleared" }) : undefined} />;
  } else if (open?.kind === "bible") {
    const { plan, reading } = open.data.bibleDay;
    sheet = open.planning
      ? <BiblePlanSheet dateKey={open.dateKey} plan={plan} from={open.data.bibleDay.reading?.start} onClose={close} />
      : plan && reading
        ? <BibleTodaySheet dateKey={open.dateKey} day={{ ...open.data.bibleDay, plan, reading }} onClose={close} onChangePlan={() => setOpen({ ...open, planning: true })}
          onOptimistic={onReport ? (_patch, action) => {
            // The reading shows as done at once; the save runs behind it and rolls back with a message.
            const dateKey = open.dateKey;
            onReport({ kind: "bible", dateKey, state: "saving" });
            void action().catch(() => ({ ok: false, error: undefined })).then(result => {
              if (result.ok) { onReport({ kind: "bible", dateKey, state: "saved" }); router.refresh(); }
              else onReport({ kind: "bible", dateKey, state: "failed", error: result.error ?? "Couldn’t save your Bible reading. Check your connection and try again." });
            });
          } : undefined} />
        : <BibleFreeSheet dateKey={open.dateKey} initial={open.data.bibleDay.logged} onClose={close} />;
  }
  return { start, prefetch, loading, error, sheet };
}
