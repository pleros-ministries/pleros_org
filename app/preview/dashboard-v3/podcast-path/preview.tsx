"use client";

import { useMemo, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { savePodcast } from "@/app/demo/demo-data";
import { DashboardHomeView } from "@/components/dashboard/v3/home-view";
import { LearningHub } from "@/components/sogp/learning/learning-hub";
import { LearningWritesProvider, type LearningWrites } from "@/components/sogp/learning/learning-writes";
import { PathChooser } from "@/components/sogp/learning/path-chooser";
import { followedTeaching } from "@/lib/dashboard/followed-teaching";
import type { HomePodcastTeaching } from "@/lib/dashboard/home";
import type { SogpLearningState } from "@/lib/db/queries/sogp-learning";
import type { LearningEpisode, LearningViewData } from "@/lib/sogp/learning-view";
import { followedWeek, minutesLabel, newEpisodeHref, newEpisodeLabel, newEpisodeToday, newTodayNote, podcastChoiceLine } from "@/lib/sogp/podcast-follow";
import { partOf, seriesOf } from "@/lib/sogp/podcast-series";

import { home, HUB, learningView } from "../guided-tour/sample";

export type Moment = "day" | "early" | "sunday" | "sunday-missed";
const MOMENTS: Record<Moment, { todayKey: string; minutesNow: number }> = {
  day: { todayKey: "2026-12-24", minutesNow: 600 }, early: { todayKey: "2026-12-24", minutesNow: 300 },
  sunday: { todayKey: "2026-12-27", minutesNow: 600 }, "sunday-missed": { todayKey: "2026-12-27", minutesNow: 600 },
};
const parts = (series: string, count: number, released?: (part: number) => string): LearningEpisode[] => Array.from({ length: count }, (_, index) => ({ guid: `${series}-${index + 1}`, title: `${series} (Part ${index + 1})`, duration: "00:15:40", audioUrl: "", released: released?.(index + 1) })).reverse();
/** Real series names, newest first as the feed lists them; what's been heard is sample data. */
const PAST = [...parts("The Hidden Man", 10), ...parts("Faith Stand", 12), ...parts("The Mind of Man", 18), ...parts("How to Fulfil God’s Purpose", 12), ...parts("The Pursuit of God’s Purpose", 12), ...parts("The Reality of God’s Purpose", 12), ...parts("The Place of the Gospel in Your Life", 4)];
const NEW = "Spiritual Assignment in God’s Purpose";

/** The real chooser, Podcast sheet, Home and Learning on sample data; nothing is saved. */
export function PodcastPathPreview({ view, listen, moment }: { view: "new" | "change" | "home" | "learning"; listen: "new" | "past" | "both"; moment: Moment }) {
  const [client] = useState(() => new QueryClient());
  const { todayKey, minutesNow } = MOMENTS[moment];
  const episodes = useMemo(() => {
    const out = moment === "early" ? 9 : moment === "day" ? 10 : 12;
    return [...parts(NEW, out, part => `2026-12-${String(part + 14 - (part < 7 ? 1 : 0)).padStart(2, "0")}`), ...PAST];
  }, [moment]);
  const [state, setState] = useState<SogpLearningState | null>(() => view === "new" ? null : {
    path: "podcast_one", revision: 2, followsNewSince: listen === "past" ? null : "2026-12-14",
    plan: listen === "new" ? null : { episodesPerDay: 1, episodeGuids: Array.from({ length: 18 }, (_, index) => `The Mind of Man-${index + 1}`), historyEpisodeGuids: [] },
    progress: { playbackPositions: [], listenedEpisodeGuids: [1, 2, 3, 4, 5].map(part => `The Mind of Man-${part}`).concat([1, 2, 3, 4, 5, 6, 7, 8, 9, ...(moment === "sunday" ? [10, 11, 12] : moment === "sunday-missed" ? [10, 12] : [])].map(part => `${NEW}-${part}`)) },
  });
  const writes = useMemo<LearningWrites>(() => ({
    choosePath: async () => ({ ok: false, error: "Preview only." }), editPlan: async () => ({ ok: false, error: "Preview only." }),
    savePodcast: async input => { const next = savePodcast(state, input as Parameters<typeof savePodcast>[1]); setState(next); return { ok: true, value: next }; },
    href: path => path === "/dashboard/sogp" ? `?view=change&listen=${listen}` : "#",
  }), [state, listen]);
  const data: LearningViewData = { ...learningView("direct"), episodes, state };

  const heard = new Set(state?.progress.listenedEpisodeGuids ?? []), since = state?.followsNewSince ?? null;
  const titles = new Map(episodes.map(episode => [episode.guid, episode.title]));
  const remaining = (state?.plan?.episodeGuids ?? []).filter(guid => !heard.has(guid));
  const today = since ? newEpisodeToday({ episodes, since, listened: heard, heardToday: new Set(), todayKey, minutesNow }) : null;
  const first = remaining[0], title = first ? titles.get(first) ?? "" : "";
  const plan = first ? { title: `${seriesOf(title)} · ${partOf(title).replace(" ", "\u00a0")}`, href: "#", done: false, plan: { guids: [first], revision: 2 } } : null;
  const teaching: HomePodcastTeaching = today ? followedTeaching(today, plan, 2) : plan;
  const sample = home("podcast");
  const homeData = { ...sample, sogp: { ...sample.sogp!, month: null, today: { ...sample.sogp!.today!, teaching: teaching ? { dayNumber: null, podcast: true, questionGuid: null, ...teaching, ...(teaching.items ? {} : { heard: { listened: teaching.done, mark: { kind: "plan" as const, ...teaching.plan! } } }) } : null } } };
  const fresh = today?.kind === "episode" ? today.episode : null;
  const hub = { ...HUB.podcast, path: state?.path ?? null, listening: podcastChoiceLine(Boolean(since), remaining.map(guid => titles.get(guid)!)),
    card: fresh ? { eyebrow: newEpisodeLabel(today as Extract<typeof today, { kind: "episode" }>), title: seriesOf(fresh.title)!, progress: `${partOf(fresh.title)} · ${minutesLabel(fresh.duration)}`, done: 0, total: 0, href: "#", action: "Listen now", level: 1 }
      : today && !plan ? { eyebrow: "Up to date", title: newTodayNote(today)!, progress: "Every episode is in the podcast library", done: 0, total: 0, href: "#", action: "See every episode", level: 1 } : { ...HUB.podcast.card, eyebrow: "Episode 6 of 18", title: "The Mind of Man", progress: "0 of 1 episode today · 5 of 18 in your plan", done: 5, total: 18 },
    month: { ...HUB.podcast.month!, name: "December", rows: remaining.slice(0, 3).map((guid, index) => ({ weekday: ["Thu", "Fri", "Sat"][index]!, day: String(24 + index), today: index === 0, title: seriesOf(titles.get(guid)!)!, meta: partOf(titles.get(guid)!), href: "#" })), note: null, empty: "A new episode comes out each day, Monday to Saturday." },
    newEpisodes: since ? followedWeek({ episodes, since, listened: heard, todayKey }).map(day => ({ weekday: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][new Date(`${day.dateKey}T00:00:00Z`).getUTCDay()]!, day: String(Number(day.dateKey.slice(8))), today: day.dateKey === todayKey,
      title: day.episode?.title ?? "New episode", meta: day.episode ? `${day.episode.part} · ${day.heard ? "Heard" : day.dateKey === todayKey ? "New today" : "Not heard yet"}` : day.dateKey === todayKey ? newTodayNote(today!)! : "Still to come", href: day.episode ? newEpisodeHref(day.episode.guid) : null, heard: day.heard })) : null };

  return <QueryClientProvider client={client}><LearningWritesProvider value={writes}>
    {view === "home" ? <DashboardHomeView name="Sam" data={homeData} /> : view === "learning" ? <LearningHub hub={hub} learning={data} /> : <PathChooser key={state?.revision ?? 0} data={data} />}
  </LearningWritesProvider></QueryClientProvider>;
}
