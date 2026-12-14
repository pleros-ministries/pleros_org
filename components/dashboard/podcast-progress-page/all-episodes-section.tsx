"use client";

import { useState } from "react";
import Link from "next/link";
import { SearchIcon } from "lucide-react";

import type { RssEpisode } from "@/lib/anchor-rss";
import { podcastSeriesTrack } from "@/lib/podcast-journey";
import {
  groupPodcastEpisodesBySeries,
  STANDALONE_PODCAST_SERIES_ID,
} from "@/lib/podcast-progress";

import styles from "../podcast.module.css";
import { filterEpisodesByTitle, type SetListened, type ToggleListened } from "./helpers";
import { PodcastSeriesGroup } from "./series-group";

export function AllEpisodesSection({
  episodes,
  listened,
  previewMode,
  onToggleListened,
  onSetListened,
  onStartJourney,
}: {
  episodes: RssEpisode[];
  listened: Set<string>;
  previewMode: boolean;
  onToggleListened: ToggleListened;
  onSetListened: SetListened;
  /** Opens the journey picker on a series' track. */
  onStartJourney: (track: string) => void;
}) {
  const [query, setQuery] = useState("");
  const episodeGroups = groupPodcastEpisodesBySeries(filterEpisodesByTitle(episodes, query));

  return (
    <section data-podcast-section="all-episodes" className="grid min-w-0 gap-3">
      <div className={styles.sectionTitle}>
        <h2>All episodes</h2>
        <Link href="/podcast" className={styles.link}>
          Open podcast
        </Link>
      </div>

      <label className={styles.search}>
        <SearchIcon className="size-4 shrink-0" aria-hidden="true" />
        <span className="sr-only">Search episodes</span>
        <input
          type="search"
          placeholder="Search episodes"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </label>

      {episodeGroups.length ? (
        episodeGroups.map((group, index) => (
          <PodcastSeriesGroup
            key={group.id}
            group={group}
            listened={listened}
            onToggleListened={onToggleListened}
            onSetListened={onSetListened}
            previewMode={previewMode}
            defaultCollapsed={index > 0}
            onStartJourney={
              group.id === STANDALONE_PODCAST_SERIES_ID
                ? undefined
                : () => onStartJourney(podcastSeriesTrack(group.id))
            }
          />
        ))
      ) : (
        <div className={styles.panel}>
          <p className={styles.empty}>No podcast episodes match your search.</p>
        </div>
      )}
    </section>
  );
}
