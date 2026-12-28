"use client";

import { useEffect, useMemo, useState } from "react";
import { DownloadIcon, SearchIcon } from "lucide-react";

import type { Teaching } from "@/lib/db/queries/teachings";
import { teachingDate, teachingTitle } from "@/lib/teaching-title";
import { usePlayer } from "./PlayerContext";
import { LibrarySidebar } from "./LibrarySidebar";
import { PlayerBar } from "./PlayerBar";
import { PlayGlyph } from "./PlayGlyph";
import { minutes, useListening, useListeningOnArrival } from "./listening-store";

export type SortMode = "default" | "title" | "series";

function hasAudio(t: Teaching) {
  return Boolean(t.audioUrl) && !t.audioUrl.startsWith("placeholder");
}

/** One teaching: tap anywhere on it to play or pause; the one chosen takes a pale wash and a solid button. */
function TeachingRow({ teaching, showSeries }: { teaching: Teaching; showSeries: boolean }) {
  const { currentTrack, isPlaying, isLoading, failed, playTeaching } = usePlayer();
  const canPlay = hasAudio(teaching);
  const active = currentTrack?.id === teaching.id;
  const playing = active && isPlaying;
  const title = teachingTitle(teaching.title);
  const place = useListening().places[teaching.id];
  const left = place && !place.done ? place.of - place.at : 0;
  const length = left ? `${minutes(left)} left` : teaching.duration ? minutes(teaching.duration) : null;
  const facts = [place?.done ? "Listened" : null, length, showSeries ? teaching.series : null, showSeries && left ? null : teachingDate(teaching.date)].filter(Boolean).join(" · ");

  return (
    <li className={`flex items-center rounded-[14px] transition-colors duration-150 ${active ? "bg-[#eef2fd]" : canPlay ? "hover:bg-[#f6f7f9]" : ""}`}>
      <button
        type="button"
        onClick={() => playTeaching(teaching)}
        disabled={!canPlay}
        aria-label={`${playing ? "Pause" : "Play"} ${title}`}
        aria-current={active || undefined}
        className="group flex min-w-0 flex-1 items-center gap-3 rounded-[14px] py-2.5 pl-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)] disabled:opacity-50 md:gap-4 md:pl-3"
      >
        <span className={`grid size-10 shrink-0 place-items-center rounded-full transition-colors duration-150 ${active ? "bg-[var(--color-brand-blue)] text-white" : "bg-[#e9efff] text-[var(--color-brand-blue)] group-hover:bg-[#dbe5ff]"}`}>
          <PlayGlyph playing={playing} loading={active && isLoading} />
        </span>
        <span className="min-w-0 flex-1">
          <span className={`block text-[15px] font-medium leading-[1.35] ${active ? "text-[var(--color-brand-blue)]" : "text-[var(--color-text-strong)]"}`}>{title}</span>
          {active && failed ? (
            <span role="alert" className="mt-0.5 block text-[13px] leading-[1.4] text-[#a15c12]">Couldn’t play this. Tap to try again.</span>
          ) : facts || !canPlay ? (
            <span className="mt-0.5 flex items-center gap-2 text-[13px] leading-[1.4] text-[var(--color-text-muted)]">
              {left ? (
                <span aria-hidden className="h-1 w-10 shrink-0 overflow-hidden rounded-full bg-[#d9dfec]">
                  <span className="block h-full rounded-full bg-[var(--color-brand-blue)]" style={{ width: `${(place.at / place.of) * 100}%` }} />
                </span>
              ) : null}
              <span className="min-w-0">{canPlay ? facts : "Coming soon"}</span>
            </span>
          ) : null}
        </span>
      </button>
      {canPlay ? (
        <a
          href={teaching.audioUrl}
          download={`${title}.mp3`}
          target="_blank"
          rel="noreferrer"
          aria-label={`Download ${title}`}
          className="grid size-11 shrink-0 place-items-center rounded-full text-[#7a8599] outline-none transition-colors hover:text-[var(--color-brand-blue)] focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)] md:mr-1"
        >
          <DownloadIcon className="size-[18px]" strokeWidth={1.8} aria-hidden />
        </a>
      ) : null}
    </li>
  );
}

export function LibraryTable({ teachings }: { teachings: Teaching[] }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeSeries, setActiveSeries] = useState("all");
  const [sortMode, setSortMode] = useState<SortMode>("default");
  const { currentTrack, setFlatList } = usePlayer();

  const allSeries = useMemo(() => [...new Set(teachings.map((t) => t.series))], [teachings]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachings.filter((t) =>
      (activeSeries === "all" || t.series === activeSeries) &&
      (q === "" || t.title.toLowerCase().includes(q) || t.series.toLowerCase().includes(q)));
  }, [teachings, activeSeries, searchQuery]);

  // A to Z is one run of titles; otherwise each series has its own heading.
  const groups = useMemo(() => {
    if (sortMode === "title") return [{ series: null, items: [...filtered].sort((a, b) => a.title.localeCompare(b.title)) }];
    const bySeries = new Map<string, Teaching[]>();
    for (const t of filtered) bySeries.set(t.series, [...(bySeries.get(t.series) ?? []), t]);
    const list = [...bySeries].map(([series, items]) => ({ series, items }));
    return sortMode === "series" ? list.sort((a, b) => a.series.localeCompare(b.series)) : list;
  }, [filtered, sortMode]);

  // The one they were last part-way through, while they're looking at the whole Library.
  const { places } = useListeningOnArrival();
  const resume = useMemo(() => teachings
    .filter((t) => hasAudio(t) && places[t.id] && !places[t.id].done)
    .sort((a, b) => places[b.id].when - places[a.id].when)[0], [teachings, places]);
  const browsing = activeSeries === "all" && searchQuery.trim() === "";

  // What Next and Previous step through.
  useEffect(() => {
    setFlatList(groups.flatMap((g) => g.items).filter(hasAudio));
  }, [groups, setFlatList]);

  return (
    <>
      <LibrarySidebar teachings={teachings} sortMode={sortMode} setSortMode={setSortMode} />

      <div className={`min-w-0 flex-1 font-(family-name:--font-be-vietnam-pro) ${currentTrack ? "pb-32" : "pb-16"}`}>
        <div className="px-5 pt-8 md:px-9 md:pt-9">
          <h1 className="site-hero-heading text-[2rem] text-[var(--color-brand-indigo)] sm:text-[2.4rem] md:text-[2.8rem] xl:text-[3.2rem]">
            The Pleros Library
          </h1>
          <p className="mt-3 max-w-[34rem] text-[1rem] leading-[1.45] tracking-[-0.02em] text-[var(--color-text-muted)] md:text-[1.0625rem]">
            Teachings on faith, purpose, redemption and the new creation, to play here or download
          </p>

          <div className="relative mt-6">
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-[#7a8599]" strokeWidth={2} aria-hidden />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search teachings"
              aria-label="Search teachings or series"
              className="h-12 w-full rounded-[14px] border border-[var(--color-line-strong)] bg-white pl-11 pr-4 text-[16px] text-[var(--color-text-strong)] outline-none transition-[border-color,box-shadow] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-brand-blue)] focus:shadow-[0_0_0_3px_rgba(5,20,128,0.1)]"
            />
          </div>

          <div role="group" aria-label="Series" className="-mx-5 mt-3 flex gap-2 overflow-x-auto px-5 py-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0 [&::-webkit-scrollbar]:hidden">
            {["all", ...allSeries].map((s) => {
              const active = activeSeries === s;
              return (
                <button
                  key={s}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveSeries(s)}
                  className={`h-11 shrink-0 whitespace-nowrap rounded-full px-4 text-[14px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[var(--color-brand-blue)] focus-visible:ring-offset-2 ${active ? "bg-[var(--color-brand-blue)] text-white" : "bg-[#eef0f4] text-[var(--color-text)] hover:bg-[#e3e7ee]"}`}
                >
                  {s === "all" ? "All" : s}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 grid gap-8 px-3 md:px-6">
          {resume && browsing ? (
            <section aria-label="Continue listening">
              <h2 className="mb-1.5 px-2 font-(family-name:--font-sen) text-[18px] font-medium leading-[1.3] tracking-[-0.02em] text-[var(--color-text-strong)] md:px-3">Continue listening</h2>
              <ul><TeachingRow teaching={resume} showSeries /></ul>
            </section>
          ) : null}
          {filtered.length === 0 ? (
            <p className="px-2 py-12 text-center text-[15px] text-[var(--color-text-muted)]">No teachings match that. Try another word or series.</p>
          ) : groups.map(({ series, items }) => (
            <section key={series ?? "a-z"} aria-label={series ?? "All teachings"}>
              <div className="mb-1.5 flex items-baseline justify-between gap-3 px-2 md:px-3">
                <h2 className="font-(family-name:--font-sen) text-[18px] font-medium leading-[1.3] tracking-[-0.02em] text-[var(--color-text-strong)]">{series ?? "A to Z"}</h2>
                <span className="shrink-0 text-[13px] tabular-nums text-[var(--color-text-muted)]">{items.length} {items.length === 1 ? "teaching" : "teachings"}</span>
              </div>
              <ul className="grid gap-0.5">
                {items.map((t) => <TeachingRow key={t.id} teaching={t} showSeries={series === null} />)}
              </ul>
            </section>
          ))}
        </div>
      </div>

      <PlayerBar />
    </>
  );
}
