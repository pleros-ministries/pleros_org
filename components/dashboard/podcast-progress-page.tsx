"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeftIcon } from "lucide-react";

import { SogpCalendar } from "@/components/sogp/sogp-calendar";
import type { RssEpisode } from "@/lib/anchor-rss";
import type { previewMonthlyLeaderboard } from "@/lib/leaderboard/monthly";
import { cn } from "@/lib/utils";

import styles from "./podcast.module.css";
import { PodcastDailyTasks } from "./podcast-daily-tasks";
import { PodcastJourneyCard } from "./podcast-journey-card";
import { PodcastOtherDetails, PodcastProgressStrip } from "./podcast-other-details";
import { AllEpisodesSection } from "./podcast-progress-page/all-episodes-section";
import { podcastSubtitle } from "./podcast-progress-page/helpers";
import { usePodcastProgress } from "./podcast-progress-page/use-podcast-progress";
import { PodcastTrackPicker } from "./podcast-track-picker";

export function PodcastProgressPage({
  episodes,
  listenedEpisodeGuids,
  listenedOn = {},
  previewMode = false,
  initialDateKey,
  todayKey,
  calendarStartKey,
  calendarEndKey,
  prayerDateKeys,
  listenerName,
  leaderboard,
  track,
  startedOn,
  ownEpisodeGuids = [],
}: {
  episodes: RssEpisode[];
  listenedEpisodeGuids: string[];
  /** This month: the Lagos day each episode was first marked listened. */
  listenedOn?: Record<string, string>;
  previewMode?: boolean;
  initialDateKey?: string;
  todayKey: string;
  calendarStartKey: string;
  calendarEndKey: string;
  prayerDateKeys: string[];
  listenerName: string;
  /** This month's board for everyone (Pastor, 25 November 2026). */
  leaderboard: ReturnType<typeof previewMonthlyLeaderboard> | null;
  /** The stored journey choice (`podcast_journeys.track`). */
  track: string;
  /** Day 1 of that journey in Lagos time. */
  startedOn: string;
  /** Your own journey's episodes, in order (migration 0076); empty when you haven't made one. */
  ownEpisodeGuids?: string[];
}) {
  const progress = usePodcastProgress({
    episodes,
    listenedEpisodeGuids,
    listenedOn,
    initialDateKey,
    todayKey,
    calendarStartKey,
    calendarEndKey,
    prayerDateKeys,
    track,
    startedOn,
    ownEpisodeGuids,
  });
  const { journey, journeySummary, selectedDay } = progress;
  const [picker, setPicker] = useState<{ open: boolean; initialTrack: string }>({
    open: false,
    initialTrack: track,
  });

  function openPicker(initialTrack = journey.track) {
    setPicker({ open: true, initialTrack });
  }

  const subtitle = podcastSubtitle({ journeyTitle: journey.title, journeySummary, listenerName });

  return (
    <div className={styles.page}>
      {/* The live dashboard shell carries navigation; the preview has no shell. */}
      {previewMode ? (
        <Link href="/preview/dashboard" className={styles.back}>
          <ArrowLeftIcon className="size-3.5" strokeWidth={2} /> Dashboard
        </Link>
      ) : null}

      <div className={styles.heading}>
        <div>
          <h1>Podcast</h1>
          <p className={styles.sub}>{subtitle}</p>
        </div>
      </div>

      <PodcastProgressStrip summary={progress.summary} journeySummary={journeySummary} />

      <section data-podcast-section="calendar" className={cn(styles.panel, "p-3")}>
        <SogpCalendar
          days={progress.days}
          selectedDateKey={selectedDay.dateKey}
          todayKey={todayKey}
          onSelect={progress.setSelectedDateKey}
        />
      </section>

      <div data-podcast-section="daily-content" className="grid min-w-0 gap-3">
        <PodcastDailyTasks
          // A save error belongs to the day it happened on.
          key={selectedDay.dateKey}
          day={selectedDay}
          plan={journey.kind === "plan"}
          todayKey={todayKey}
          previewMode={previewMode}
          onSetEpisodeListened={progress.toggleLocalListened}
          onSetPrayerComplete={progress.setLocalPrayerComplete}
        />
        <PodcastJourneyCard
          journey={journey}
          summary={journeySummary}
          onChangeJourney={() => openPicker()}
        />
      </div>

      <AllEpisodesSection
        episodes={episodes}
        listened={progress.listened}
        previewMode={previewMode}
        onToggleListened={progress.toggleLocalListened}
        onSetListened={progress.setLocalSeriesListened}
        onStartJourney={openPicker}
      />

      <PodcastOtherDetails leaderboard={leaderboard} previewMode={previewMode} />

      <PodcastTrackPicker
        open={picker.open}
        onOpenChange={(open) => setPicker((current) => ({ ...current, open }))}
        currentTrack={journey.track}
        initialTrack={picker.initialTrack}
        catalogue={progress.catalogue}
        ownEpisodes={progress.ownEpisodes}
        listened={progress.listened}
        previewMode={previewMode}
        onChosen={progress.chooseTrack}
      />
    </div>
  );
}
