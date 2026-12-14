"use client";

import { useState } from "react";

import type { RssEpisode } from "@/lib/anchor-rss";
import {
  buildPodcastDays,
  buildPodcastJourneyDays,
  buildPodcastSeriesCatalogue,
  resolvePodcastJourney,
  summarisePodcastJourney,
  summarisePodcastProgress,
} from "@/lib/podcast-journey";

import { pickInitialDateKey } from "./helpers";

export type PodcastProgressInput = {
  episodes: RssEpisode[];
  listenedEpisodeGuids: string[];
  listenedOn: Record<string, string>;
  initialDateKey?: string;
  todayKey: string;
  calendarStartKey: string;
  calendarEndKey: string;
  prayerDateKeys: string[];
  track: string;
  startedOn: string;
  ownEpisodeGuids: string[];
};

/**
 * The page's optimistic copy of what's listened, prayed and chosen. One local
 * state feeds the calendar, the day's tasks and the full list, so a tick in
 * any of them shows in the others at once.
 */
export function usePodcastProgress(input: PodcastProgressInput) {
  const { episodes, todayKey, calendarStartKey, calendarEndKey } = input;
  // Seeded once from the server; the page then owns them until the next load.
  const [localListenedGuids, setLocalListenedGuids] = useState(() => input.listenedEpisodeGuids);
  const [localListenedOn, setLocalListenedOn] = useState(() => input.listenedOn);
  const [localPrayerDateKeys, setLocalPrayerDateKeys] = useState(() => input.prayerDateKeys);
  const [localTrack, setLocalTrack] = useState(() => input.track);
  const [localStartedOn, setLocalStartedOn] = useState(() => input.startedOn);
  const [selectedDateKey, setSelectedDateKey] = useState(() => pickInitialDateKey(input));
  const listened = new Set(localListenedGuids);
  const prayed = new Set(localPrayerDateKeys);
  const catalogue = buildPodcastSeriesCatalogue(episodes);
  const ownEpisodes = input.ownEpisodeGuids.flatMap((guid) => episodes.find((episode) => episode.guid === guid) ?? []);
  const journey = resolvePodcastJourney({
    track: localTrack,
    startedOn: localStartedOn,
    catalogue,
    ownEpisodes,
  });
  const days =
    journey.kind === "plan"
      ? buildPodcastJourneyDays({
          planEpisodes: journey.episodes,
          todayKey,
          listenedGuids: listened,
          listenedOn: localListenedOn,
          prayerDateKeys: prayed,
        })
      : buildPodcastDays({
          episodes,
          listenedGuids: listened,
          prayerDateKeys: prayed,
          todayKey,
          startKey: calendarStartKey,
          endKey: calendarEndKey,
        });
  const journeySummary =
    journey.kind === "plan" ? summarisePodcastJourney(journey.episodes, listened) : null;
  // Today is always in the month; the latest-releases calendar opens on it too.
  const defaultDay = days.find((day) => day.dateKey === todayKey) ?? days.at(-1)!;
  const selectedDay =
    days.find((day) => day.dateKey === selectedDateKey) ?? defaultDay;
  const summary = summarisePodcastProgress({
    episodes,
    listenedGuids: listened,
    prayerDateKeys: prayed,
    todayKey,
  });

  // A tick is today's listening, so the month shows it on today.
  function setLocalListenedDays(episodeGuids: string[], nextListened: boolean) {
    setLocalListenedOn((current) => {
      const next = { ...current };
      for (const guid of episodeGuids) {
        if (!nextListened) delete next[guid];
        else if (!listened.has(guid)) next[guid] = todayKey;
      }
      return next;
    });
  }

  function toggleLocalListened(episodeGuid: string, nextListened: boolean) {
    setLocalListenedDays([episodeGuid], nextListened);
    setLocalListenedGuids((current) => {
      if (nextListened) {
        return current.includes(episodeGuid) ? current : [...current, episodeGuid];
      }

      return current.filter((guid) => guid !== episodeGuid);
    });
  }

  function setLocalSeriesListened(episodeGuids: string[], nextListened: boolean) {
    setLocalListenedDays(episodeGuids, nextListened);
    setLocalListenedGuids((current) => {
      if (nextListened) {
        return [...new Set([...current, ...episodeGuids])];
      }

      const removed = new Set(episodeGuids);
      return current.filter((guid) => !removed.has(guid));
    });
  }

  function chooseTrack(nextTrack: string) {
    setLocalTrack(nextTrack);
    setLocalStartedOn(todayKey);
    setSelectedDateKey(todayKey);
  }

  function setLocalPrayerComplete(dateKey: string, complete: boolean) {
    setLocalPrayerDateKeys((current) => {
      if (complete) {
        return current.includes(dateKey) ? current : [...current, dateKey];
      }

      return current.filter((key) => key !== dateKey);
    });
  }

  return {
    listened,
    catalogue,
    ownEpisodes,
    journey,
    days,
    journeySummary,
    selectedDay,
    summary,
    setSelectedDateKey,
    toggleLocalListened,
    setLocalSeriesListened,
    chooseTrack,
    setLocalPrayerComplete,
  };
}
