"use client";

import { useActionState, useState } from "react";
import { ChevronDownIcon } from "lucide-react";

import { markSelectedPodcastEpisodesListenedAction } from "@/app/_actions/podcast-progress-actions";
import type { PodcastEpisodeGroup } from "@/lib/podcast-progress";
import { cn } from "@/lib/utils";

import styles from "../podcast.module.css";
import { EpisodeRow } from "./episode-row";
import { FoldPanel } from "./fold-panel";
import { INITIAL_STATE, markAllLabel, type SetListened, type ToggleListened } from "./helpers";
import { MarkAllAsListenedButton } from "./mark-all-button";

function SeriesToggle({
  group,
  listenedCount,
  isCollapsed,
  contentId,
  onToggle,
}: {
  group: PodcastEpisodeGroup;
  listenedCount: number;
  isCollapsed: boolean;
  contentId: string;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      aria-expanded={!isCollapsed}
      aria-controls={contentId}
      onClick={onToggle}
      className={styles.seriesToggle}
    >
      <span className={styles.rowCopy}>
        <h3>{group.title}</h3>
        <span className={styles.rowMeta}>
          {listenedCount} of {group.episodes.length} listened
        </span>
      </span>
      <ChevronDownIcon
        className={cn(
          "size-4 shrink-0 text-[#a6abb2] transition-transform",
          !isCollapsed && "rotate-180",
        )}
      />
    </button>
  );
}

/** Mark all: a local button in the preview, a saving form otherwise. */
function MarkAllControl({
  seriesEpisodeGuids,
  allEpisodesListened,
  disabled,
  previewMode,
  formAction,
  onSetListened,
}: {
  seriesEpisodeGuids: string[];
  allEpisodesListened: boolean;
  disabled: boolean;
  previewMode: boolean;
  formAction: (formData: FormData) => void;
  onSetListened: SetListened;
}) {
  const nextListened = !allEpisodesListened;

  if (previewMode) {
    return (
      <button
        type="button"
        disabled={disabled}
        onClick={() => onSetListened(seriesEpisodeGuids, nextListened)}
        className={styles.btn}
        data-small=""
      >
        {markAllLabel(allEpisodesListened)}
      </button>
    );
  }

  return (
    <form
      action={formAction}
      onSubmit={() => onSetListened(seriesEpisodeGuids, nextListened)}
    >
      <input type="hidden" name="listened" value={nextListened ? "true" : "false"} />
      {seriesEpisodeGuids.map((episodeGuid) => (
        <input key={episodeGuid} type="hidden" name="episodeGuid" value={episodeGuid} />
      ))}
      <MarkAllAsListenedButton
        allEpisodesListened={allEpisodesListened}
        disabled={disabled}
      />
    </form>
  );
}

export function PodcastSeriesGroup({
  group,
  listened,
  onToggleListened,
  onSetListened,
  previewMode,
  defaultCollapsed,
  onStartJourney,
}: {
  group: PodcastEpisodeGroup;
  listened: Set<string>;
  onToggleListened: ToggleListened;
  onSetListened: SetListened;
  previewMode: boolean;
  defaultCollapsed: boolean;
  /** Opens the journey picker on this series; absent for standalone episodes. */
  onStartJourney?: () => void;
}) {
  const [isCollapsed, setIsCollapsed] = useState(defaultCollapsed);
  const [state, formAction] = useActionState(
    markSelectedPodcastEpisodesListenedAction,
    INITIAL_STATE,
  );
  const listenedCount = group.episodes.filter((episode) =>
    listened.has(episode.guid),
  ).length;
  const seriesEpisodeGuids = group.episodes.map((episode) => episode.guid);
  const allEpisodesListened = group.episodes.length > 0 && listenedCount === group.episodes.length;
  const contentId = `podcast-series-${group.id}-episodes`;

  return (
    <section className={styles.panel}>
      <div
        className={cn(
          styles.seriesHead,
          "transition-[padding] duration-200 ease-out",
          isCollapsed ? "px-3.5 py-3" : "px-3.5 pb-0 pt-3",
        )}
      >
        <SeriesToggle
          group={group}
          listenedCount={listenedCount}
          isCollapsed={isCollapsed}
          contentId={contentId}
          onToggle={() => setIsCollapsed((current) => !current)}
        />

        <FoldPanel isCollapsed={isCollapsed} innerClassName="grid min-h-0 gap-2 overflow-hidden">
          <div className={cn(styles.actions, "pb-3")}>
            <MarkAllControl
              seriesEpisodeGuids={seriesEpisodeGuids}
              allEpisodesListened={allEpisodesListened}
              disabled={!seriesEpisodeGuids.length || isCollapsed}
              previewMode={previewMode}
              formAction={formAction}
              onSetListened={onSetListened}
            />
            {onStartJourney ? (
              <button
                type="button"
                disabled={isCollapsed}
                onClick={onStartJourney}
                className={styles.btn}
                data-quiet=""
                data-small=""
              >
                Listen as a daily journey
              </button>
            ) : null}
          </div>
          {!previewMode && state.error ? (
            <p className={cn(styles.error, "pb-2")}>{state.error}</p>
          ) : null}
        </FoldPanel>
      </div>

      <FoldPanel id={contentId} isCollapsed={isCollapsed} innerClassName="min-h-0 overflow-hidden">
        {group.episodes.map((episode) => (
          <EpisodeRow
            key={episode.guid}
            episode={episode}
            listened={listened.has(episode.guid)}
            onToggleListened={onToggleListened}
            previewMode={previewMode}
          />
        ))}
      </FoldPanel>
    </section>
  );
}
