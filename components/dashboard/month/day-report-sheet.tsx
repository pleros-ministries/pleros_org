"use client";

import { useEffect, useRef, useState } from "react";

import { getDayDevotionAction } from "@/app/_actions/day-devotion-actions";
import { BibleFreeSheet, BiblePlanSheet, BibleTodaySheet, PrayerWatchSheet } from "@/components/community/report/devotion-sheets";
import type { DayDevotion } from "@/lib/dashboard/day-devotion";

export type DayReportKind = "prayer" | "bible";

/**
 * Report Prayer Watch or Bible reading from Home without leaving it (user,
 * 2 December 2026): the same sheets My reports uses. Today's data comes with
 * Home and another day's loads as soon as it's tapped, so a sheet opens at once.
 * Each sheet saves on its own and refreshes Home; a reopened sheet never waits.
 */
export function useDayReportSheet(initial: Record<string, DayDevotion> = {}) {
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
    sheet = <PrayerWatchSheet dateKey={open.dateKey} attended={open.data.prayerWatch} times={open.data.prayerTimes} onClose={close} />;
  } else if (open?.kind === "bible") {
    const { plan, reading } = open.data.bibleDay;
    sheet = open.planning
      ? <BiblePlanSheet dateKey={open.dateKey} plan={plan} onClose={close} />
      : plan && reading
        ? <BibleTodaySheet dateKey={open.dateKey} day={{ ...open.data.bibleDay, plan, reading }} onClose={close} onChangePlan={() => setOpen({ ...open, planning: true })} />
        : <BibleFreeSheet dateKey={open.dateKey} initial={open.data.bibleDay.logged} onClose={close} />;
  }
  return { start, prefetch, loading, error, sheet };
}
