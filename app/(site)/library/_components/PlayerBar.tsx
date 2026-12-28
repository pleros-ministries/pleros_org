"use client";

import { useState } from "react";
import { DownloadIcon, RotateCcwIcon, RotateCwIcon, SkipBackIcon, SkipForwardIcon, Volume2Icon } from "lucide-react";

import { teachingTitle } from "@/lib/teaching-title";
import { BACK, FORWARD, usePlayer } from "./PlayerContext";
import { SPEEDS } from "./listening-store";
import { PlayGlyph } from "./PlayGlyph";

function clock(s: number): string {
  const total = Number.isFinite(s) ? Math.max(0, Math.floor(s)) : 0;
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  return `${hours ? `${hours}:${String(minutes).padStart(2, "0")}` : minutes}:${String(total % 60).padStart(2, "0")}`;
}

const control = "relative grid size-11 shrink-0 place-items-center rounded-full text-[var(--color-text)] outline-none transition-colors hover:bg-[#f1f3f7] focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)]";

function SeekBar() {
  const { currentTime, duration, seek } = usePlayer();
  // While it's being dragged the time follows the finger; the recording only jumps on letting go.
  const [dragged, setDragged] = useState<number | null>(null);
  const at = dragged ?? currentTime;
  const settle = () => {
    if (dragged === null) return;
    seek(dragged);
    setDragged(null);
  };
  return (
    <>
      <span className="min-w-9">{clock(at)}</span>
      <input
        type="range"
        min={0}
        max={Math.max(1, Math.floor(duration))}
        step={5}
        value={at}
        disabled={duration <= 0}
        onChange={(e) => setDragged(Number(e.target.value))}
        onPointerUp={settle}
        onTouchEnd={settle}
        onKeyUp={settle}
        onBlur={settle}
        aria-label="Seek"
        aria-valuetext={`${clock(at)} of ${clock(duration)}`}
        className="h-7 min-w-0 flex-1 cursor-pointer accent-[var(--color-brand-blue)] disabled:opacity-40"
      />
      <span className="min-w-9 text-right">{duration > 0 ? `-${clock(duration - at)}` : ""}</span>
    </>
  );
}

export function PlayerBar() {
  const { currentTrack, isPlaying, isLoading, failed, volume, speed, togglePlay, playNext, playPrev, skip, setSpeed, setVolume } = usePlayer();
  if (!currentTrack) return null;
  const title = teachingTitle(currentTrack.title);

  return (
    <div
      role="region"
      aria-label="Audio player"
      className="fixed inset-x-0 bottom-0 z-[200] border-t border-[var(--color-line)] bg-white pb-[env(safe-area-inset-bottom)] font-(family-name:--font-be-vietnam-pro) shadow-[0_-8px_28px_rgba(13,23,38,0.07)]"
    >
      <div className="mx-auto grid max-w-[1180px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 pb-2 pt-2 md:grid-cols-[minmax(0,15rem)_auto_minmax(0,1fr)_auto] md:gap-x-6 md:px-7 md:py-3">
        <div className="col-span-2 flex items-center gap-2.5 text-[12px] tabular-nums text-[var(--color-text-muted)] md:order-3 md:col-span-1">
          <SeekBar />
          <select
            value={speed}
            onChange={(e) => setSpeed(Number(e.target.value))}
            aria-label="Playback speed"
            // The site's own select style adds an arrow and room for it; this one is a plain chip.
            style={{ backgroundImage: "none", paddingInline: 0, width: 52 }}
            className="h-9 shrink-0 cursor-pointer appearance-none rounded-[10px] bg-[#eef0f4] text-center text-[13px] font-medium text-[var(--color-text)] outline-none hover:bg-[#e3e7ee] focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)]"
          >
            {SPEEDS.map((s) => <option key={s} value={s}>{s}×</option>)}
          </select>
        </div>

        <div className="min-w-0 md:order-1">
          <p className="truncate text-[14px] font-medium leading-[1.35] text-[var(--color-text-strong)]">{title}</p>
          <p className={`truncate text-[12.5px] ${failed ? "text-[#a15c12]" : "text-[var(--color-text-muted)]"}`}>{failed ? "Couldn’t play this. Try again." : currentTrack.series}</p>
        </div>

        <div className="flex items-center md:order-2 md:gap-1">
          <button type="button" onClick={playPrev} aria-label="Previous teaching" className={`${control} max-md:hidden`}><SkipBackIcon className="size-[18px] fill-current" aria-hidden /></button>
          <button type="button" onClick={() => skip(-BACK)} aria-label={`Back ${BACK} seconds`} className={control}>
            <RotateCcwIcon className="size-7" strokeWidth={1.5} aria-hidden /><span aria-hidden className="absolute text-[9px] font-medium">{BACK}</span>
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={failed ? "Try again" : isPlaying ? "Pause" : "Play"}
            className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--color-brand-blue)] text-white outline-none transition-colors hover:bg-[var(--color-brand-blue-hover)] focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)] focus-visible:ring-offset-2"
          >
            <PlayGlyph playing={isPlaying} loading={isLoading} className="size-5" />
          </button>
          <button type="button" onClick={() => skip(FORWARD)} aria-label={`Forward ${FORWARD} seconds`} className={control}>
            <RotateCwIcon className="size-7" strokeWidth={1.5} aria-hidden /><span aria-hidden className="absolute text-[9px] font-medium">{FORWARD}</span>
          </button>
          <button type="button" onClick={playNext} aria-label="Next teaching" className={`${control} max-md:hidden`}><SkipForwardIcon className="size-[18px] fill-current" aria-hidden /></button>
        </div>

        <div className="hidden items-center gap-2 md:order-4 md:flex">
          <Volume2Icon className="size-4 shrink-0 text-[#7a8599]" aria-hidden />
          <input type="range" min={0} max={1} step={0.05} value={volume} onChange={(e) => setVolume(Number(e.target.value))} aria-label="Volume" className="w-20 accent-[var(--color-brand-blue)]" />
          <a href={currentTrack.audioUrl} download={`${title}.mp3`} target="_blank" rel="noreferrer" aria-label={`Download ${title}`} className={control}><DownloadIcon className="size-[18px]" strokeWidth={1.8} aria-hidden /></a>
        </div>
      </div>
    </div>
  );
}
