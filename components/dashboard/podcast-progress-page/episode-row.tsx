"use client";

import { useActionState, useRef, type MouseEvent } from "react";
import { useFormStatus } from "react-dom";
import { CheckIcon, PlayIcon } from "lucide-react";

import { togglePodcastEpisodeProgressAction } from "@/app/_actions/podcast-progress-actions";
import type { RssEpisode } from "@/lib/anchor-rss";

import styles from "../podcast.module.css";
import { durationLabel } from "../podcast-daily-tasks";
import { formatDate, INITIAL_STATE, type ToggleListened } from "./helpers";

type EpisodeProps = {
  episode: RssEpisode;
  listened: boolean;
  onToggleListened: ToggleListened;
  previewMode: boolean;
};

function EpisodeProgressCheckbox({ episode, listened, onToggleListened, previewMode }: EpisodeProps) {
  const { pending } = useFormStatus();

  return (
    <input
      type="checkbox"
      aria-label={`Mark ${episode.title} as listened`}
      checked={listened}
      disabled={pending}
      onChange={(event) => {
        onToggleListened(episode.guid, event.currentTarget.checked);

        if (!previewMode) {
          event.currentTarget.form?.requestSubmit();
        }
      }}
    />
  );
}

/** A tick once listened, else the episode's number, else a play mark. */
function EpisodeChipMark({ episode, listened }: { episode: RssEpisode; listened: boolean }) {
  if (listened) {
    return <CheckIcon className="size-4" strokeWidth={2.4} aria-hidden="true" />;
  }

  if (episode.episodeNumber) {
    return <span aria-hidden="true">{episode.episodeNumber}</span>;
  }

  return <PlayIcon className="size-3.5" fill="currentColor" strokeWidth={0} aria-hidden="true" />;
}

export function EpisodeRow({ episode, listened, onToggleListened, previewMode }: EpisodeProps) {
  const [state, formAction] = useActionState(
    togglePodcastEpisodeProgressAction,
    INITIAL_STATE,
  );
  const formRef = useRef<HTMLFormElement>(null);
  const meta = [formatDate(episode.isoDate), durationLabel(episode.duration)]
    .filter(Boolean)
    .join(" · ");

  function handleEpisodeRowClick(event: MouseEvent<HTMLElement>) {
    const target = event.target;

    if (
      !(target instanceof Element) ||
      target.closest("a,button,input,label")
    ) {
      return;
    }

    onToggleListened(episode.guid, !listened);

    if (!previewMode) {
      formRef.current?.requestSubmit();
    }
  }

  return (
    <article onClick={handleEpisodeRowClick} className={styles.epRow}>
      <form ref={formRef} action={formAction}>
        <input type="hidden" name="episodeGuid" value={episode.guid} />
        <input type="hidden" name="listened" value={listened ? "true" : "false"} />
        {/* The number chip is the listened checkbox: blue with a tick once listened. */}
        <label className={styles.epCheck} data-done={listened || undefined}>
          <span className="sr-only">Mark {episode.title} as listened</span>
          <EpisodeChipMark episode={episode} listened={listened} />
          <EpisodeProgressCheckbox
            episode={episode}
            listened={listened}
            onToggleListened={onToggleListened}
            previewMode={previewMode}
          />
        </label>
      </form>

      <div className={styles.rowCopy}>
        <h4 className={styles.rowTitleWrap}>
          <a
            href={episode.link}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.epTitle}
          >
            {episode.title}
          </a>
        </h4>
        {meta ? <span className={styles.rowMeta}>{meta}</span> : null}
        {!previewMode && state.error ? (
          <p className={styles.error}>{state.error}</p>
        ) : null}
      </div>

      {listened ? (
        <span className={styles.epEnd}>
          <span className={styles.pill} data-tone="done">
            Listened
          </span>
        </span>
      ) : null}
    </article>
  );
}
