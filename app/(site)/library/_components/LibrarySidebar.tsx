"use client";

import { ArrowDownAZIcon, LayersIcon, ListIcon } from "lucide-react";

import type { Teaching } from "@/lib/db/queries/teachings";
import { teachingDate, teachingTitle } from "@/lib/teaching-title";
import type { SortMode } from "./LibraryTable";
import { usePlayer } from "./PlayerContext";
import { PlayGlyph } from "./PlayGlyph";

const SORT_OPTIONS = [
  { mode: "default", label: "Library order", Icon: ListIcon },
  { mode: "title", label: "Title, A to Z", Icon: ArrowDownAZIcon },
  { mode: "series", label: "Series, A to Z", Icon: LayersIcon },
] as const;

export function LibrarySidebar({ teachings, sortMode, setSortMode }: { teachings: Teaching[]; sortMode: SortMode; setSortMode: (mode: SortMode) => void }) {
  const { currentTrack, isPlaying, isLoading, playTeaching } = usePlayer();
  const recent = teachings.filter((t) => t.date && t.audioUrl && !t.audioUrl.startsWith("placeholder")).sort((a, b) => b.sn - a.sn).slice(0, 6);
  const heading = "mb-2 px-2.5 text-[13px] font-medium text-[var(--color-text-muted)]";
  const row = "flex w-full items-center gap-3 rounded-[10px] px-2.5 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)]";

  return (
    <aside className="sticky top-[4.25rem] hidden h-[calc(100vh-4.25rem)] w-[264px] shrink-0 flex-col gap-7 overflow-y-auto border-r border-[var(--color-line)] px-4 py-7 font-(family-name:--font-be-vietnam-pro) md:flex">
      <div role="group" aria-label="Sort by">
        <p className={heading}>Sort by</p>
        {SORT_OPTIONS.map(({ mode, label, Icon }) => {
          const active = sortMode === mode;
          return (
            <button key={mode} type="button" aria-pressed={active} onClick={() => setSortMode(mode)}
              className={`${row} h-10 text-[14px] font-medium ${active ? "bg-[#eef2fd] text-[var(--color-brand-blue)]" : "text-[var(--color-text)] hover:bg-[#f6f7f9]"}`}>
              <Icon className="size-4 shrink-0" strokeWidth={2} aria-hidden />
              {label}
            </button>
          );
        })}
      </div>

      <div>
        <p className={heading}>Recently added</p>
        {recent.map((t) => {
          const active = currentTrack?.id === t.id;
          return (
            <button key={t.id} type="button" onClick={() => playTeaching(t)} aria-label={`${active && isPlaying ? "Pause" : "Play"} ${teachingTitle(t.title)}`}
              className={`${row} py-2 ${active ? "bg-[#eef2fd]" : "hover:bg-[#f6f7f9]"}`}>
              <span className={`grid size-8 shrink-0 place-items-center rounded-full ${active ? "bg-[var(--color-brand-blue)] text-white" : "bg-[#e9efff] text-[var(--color-brand-blue)]"}`}>
                <PlayGlyph playing={active && isPlaying} loading={active && isLoading} className="size-3.5" />
              </span>
              <span className="min-w-0">
                <span className={`line-clamp-2 text-[13.5px] font-medium leading-[1.35] ${active ? "text-[var(--color-brand-blue)]" : "text-[var(--color-text-strong)]"}`}>{teachingTitle(t.title)}</span>
                <span className="block text-[12px] text-[var(--color-text-muted)]">{teachingDate(t.date)}</span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
