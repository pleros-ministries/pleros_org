"use client";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, ChevronDownIcon, PlusIcon, SearchIcon } from "lucide-react";

import { DashboardIcon } from "@/components/dashboard/v3/primitives";
import { isLessonKey } from "@/lib/sogp/learning-input";
import { learningWriteNotice, type LearningEpisode, type LearningViewData } from "@/lib/sogp/learning-view";
import { partOf, seriesKey, seriesOf, type SeriesGroup } from "@/lib/sogp/podcast-series";

import { useLearningWrites } from "./learning-writes";
import learn from "./learning.module.css";
import styles from "./learning-paths.module.css";
import { saveFailure } from "@/lib/stale-page";

const shortDay = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "Africa/Lagos" });
const longDate = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "Africa/Lagos" });
const doneBy = (days: number) => longDate.format(new Date(Date.now() + Math.max(0, days - 1) * 86_400_000));
const clock = (duration: string) => duration.replace(/^00:/, "").replace(/^0(\d:)/, "$1");

type Group = SeriesGroup<LearningEpisode>;

/** Library teachings grouped by their series, in Library order. */
function libraryGroups(teachings: LearningEpisode[]): Group[] {
  const groups = new Map<string, Group>();
  for (const teaching of teachings) {
    const key = teaching.series ?? "Teachings";
    const group = groups.get(key) ?? { id: key, title: key, items: [] };
    group.items.push(teaching);
    groups.set(key, group);
  }
  return [...groups.values()];
}

/** Saves the plan (the path may already be saved) and ends on Learning, like every path (user, 24 November). */
function useSavePlan(data: LearningViewData, path: "traditional") {
  const router = useRouter();
  const query = useQueryClient();
  const writes = useLearningWrites();
  const [saving, startSave] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const save = (guids: string[]) => {
    setError(null);
    startSave(async () => {
      try {
        const result = await writes.choosePath({ path, expectedRevision: data.state?.revision ?? 0, episodeGuids: guids });
        if (!result.ok) { setError(result.error); return; }
        query.setQueryData<LearningViewData>(["sogp", "learning-v3"], old => ({ ...(old ?? data), state: result.value }));
        router.push(writes.href("/dashboard/sogp")); router.refresh();
      } catch (cause) { setError(saveFailure(cause, "Couldn’t save your plan. Check your connection and try again; your picks are still here.")); }
    });
  };
  return { save, saving, error: error ?? (!data.canWrite ? learningWriteNotice(data) : null) };
}

/**
 * Pick series or single items, with a running count, then put them in order.
 * For the Doctrinal path's own picks.
 */
function Picker({ groups, chosen, setChosen, max, perDay, unit, searchLabel, onReview, intro }: {
  groups: Group[]; chosen: string[]; setChosen: (update: (list: string[]) => string[]) => void; max: number; perDay: 1 | 2;
  unit: { one: string; many: string }; searchLabel: string; onReview: () => void; intro?: React.ReactNode;
}) {
  // Every list starts closed; people open what they want (Pastor, 2 December 2026).
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const full = chosen.length >= max;
  const days = Math.ceil(chosen.length / perDay);
  const toggle = (guid: string) => setChosen(list => list.includes(guid) ? list.filter(item => item !== guid) : list.length >= max ? list : [...list, guid]);
  const addGroup = (guids: string[]) => setChosen(list => { const have = new Set(list); const group = new Set(guids); return guids.every(guid => have.has(guid)) ? list.filter(guid => !group.has(guid)) : [...list, ...guids.filter(guid => !have.has(guid))].slice(0, max); });
  const chosenSet = new Set(chosen);
  const needle = query.trim().toLowerCase();
  const visible = groups.map(group => {
    const groupHit = group.title.toLowerCase().includes(needle);
    return { group, groupHit, items: !needle || groupHit ? group.items : group.items.filter(item => item.title.toLowerCase().includes(needle)) };
  }).filter(entry => !needle || entry.groupHit || entry.items.length);
  return <>
    {intro}
    <label className={styles.search} data-tour="plan-search"><SearchIcon className="size-4" strokeWidth={2} aria-hidden="true" /><input type="search" placeholder={searchLabel} value={query} onChange={event => setQuery(event.target.value)} aria-label={searchLabel} /></label>
    <div className={styles.box}>{visible.map(({ group, groupHit, items }) => {
      const guids = group.items.map(item => item.guid);
      const picked = guids.filter(guid => chosenSet.has(guid)).length;
      const expanded = open === group.id || (needle !== "" && !groupHit);
      return <div key={group.id} className={styles.series}>
        <div className={styles.seriesRow}>
          <button type="button" className={styles.toggle} aria-expanded={expanded} onClick={() => setOpen(open === group.id ? null : group.id)}>
            <strong>{group.title}</strong>
            <span>{picked ? `${picked} of ${guids.length} added` : `${guids.length} ${guids.length === 1 ? unit.one : unit.many}`}<ChevronDownIcon className="size-3.5" strokeWidth={2} aria-hidden="true" /></span>
          </button>
          <button type="button" className={styles.add} data-tour="plan-add" aria-pressed={picked === guids.length} disabled={full && picked === 0} onClick={() => addGroup(guids)}>
            {picked === guids.length ? <><CheckIcon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />Added</> : <><PlusIcon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />{picked ? "Add the rest" : "Add all"}</>}
          </button>
        </div>
        <div className={styles.more} data-open={expanded} inert={!expanded}><div className={styles.moreInner}><div className={styles.items}>{items.map(item => {
          const on = chosenSet.has(item.guid);
          return <button key={item.guid} type="button" className={styles.item} aria-pressed={on} disabled={!on && full} onClick={() => toggle(item.guid)}>
            <span className={styles.tick} aria-hidden="true">{on ? <CheckIcon className="size-3" strokeWidth={3} /> : null}</span>
            <span>{seriesOf(item.title) && seriesKey(seriesOf(item.title)!) === seriesKey(group.title) ? partOf(item.title) : item.title}</span><span className={styles.dur}>{item.duration ? clock(item.duration) : ""}</span>
          </button>;
        })}</div></div></div>
      </div>;
    })}{visible.length === 0 ? <p className={`${learn.muted} p-4`}>Nothing matches “{query}”.</p> : null}</div>
    <div className={styles.tray} data-tour="plan-tray">
      <div className={styles.trayRow}><span className={styles.trayCount}><b>{chosen.length} of {max} {unit.many}</b>{chosen.length ? <button type="button" className={styles.clear} onClick={() => setChosen(() => [])}>Clear</button> : null}</span><span className={styles.dur}>{chosen.length ? perDay === 1 ? `Done by ${doneBy(days)}` : `${days} ${days === 1 ? "day" : "days"} · done by ${doneBy(days)}` : `Add ${unit.many} to begin`}</span></div>
      <div className={styles.meter} aria-hidden="true"><i style={{ transform: `scaleX(${Math.min(1, chosen.length / max)})` }} /></div>
      <button type="button" className={learn.primary} disabled={!chosen.length} onClick={onReview} data-tour="plan-review" style={{ width: "100%" }}>Put them in order<DashboardIcon name="right" size={16} /></button>
    </div>
  </>;
}

/** One row per day; any item moves up or down. Saving starts the plan. */
function Review({ order, setOrder, items, perDay, eyebrow, unit, saving, error, onBack, onStart }: {
  order: string[]; setOrder: (update: (list: string[]) => string[]) => void; items: Map<string, LearningEpisode>; perDay: 1 | 2; eyebrow: string;
  unit: string; saving: boolean; error: string | null; onBack: () => void; onStart: () => void;
}) {
  const [shown, setShown] = useState(8);
  const days = Array.from({ length: Math.ceil(order.length / perDay) }, (_, day) => order.slice(day * perDay, day * perDay + perDay));
  const move = (index: number, by: -1 | 1) => setOrder(list => { const next = [...list]; const [item] = next.splice(index, 1); next.splice(index + by, 0, item!); return next; });
  return <section className={learn.page}>
    <header className={learn.header}><p className={learn.eyebrow}>{eyebrow}</p><h1>Your {days.length} {days.length === 1 ? "day" : "days"}</h1><p className={styles.lede}>Done by {doneBy(days.length)}. Move any {unit} up or down</p></header>
    <div className={styles.box}>{days.slice(0, shown).map((guids, day) => <div key={day} className={styles.day} data-tour={day === 0 ? "plan-day" : undefined}>
      <span className={styles.dayLabel}>Day {day + 1}{perDay === 1 && items.get(guids[0]!)?.series ? ` · ${items.get(guids[0]!)!.series}` : ""}</span>
      {guids.map((guid, offset) => {
        const index = day * perDay + offset, item = items.get(guid), title = item?.title ?? "No longer available";
        return <div key={guid} className={styles.dayItem}>
          <span>{title}{item?.duration ? <span className={styles.dur}> · {clock(item.duration)}</span> : null}</span>
          <button type="button" className={styles.move} aria-label={`Move ${title} earlier`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUpIcon className="size-4" strokeWidth={2} /></button>
          <button type="button" className={styles.move} aria-label={`Move ${title} later`} disabled={index === order.length - 1} onClick={() => move(index, 1)}><ArrowDownIcon className="size-4" strokeWidth={2} /></button>
        </div>;
      })}
    </div>)}</div>
    {shown < days.length ? <button type="button" className={`${styles.add} ${styles.showMore}`} onClick={() => setShown(count => count + 8)}>Show more days</button> : null}
    <div className={styles.footer}>
      {error ? <p role="alert" className={learn.error}>{error}</p> : null}
      <button type="button" className={learn.primary} disabled={saving || !order.length} onClick={onStart} data-tour="plan-start">{saving ? "Saving…" : "Start my plan"}<DashboardIcon name="check" /></button>
      <button type="button" className={learn.secondary} disabled={saving} onClick={onBack}>Back</button>
    </div>
  </section>;
}

/**
 * The Doctrinal path's plan (Pastor, 2 December 2026; mockup /preview/dashboard-v3/doctrinal-levels):
 * PPC's three levels. Suggested path takes them all in order, Level 1, 2 then 3; Choose your
 * path picks teachings from closed level lists and puts them in order. Either way the
 * teachings keep their quiz and written response.
 */
export function DoctrinalPlanner({ data }: { data: LearningViewData }) {
  const lessons = useMemo(() => data.episodes.filter(episode => isLessonKey(episode.guid)), [data.episodes]);
  const items = useMemo(() => new Map(lessons.map(item => [item.guid, item])), [lessons]);
  const groups = useMemo(() => libraryGroups(lessons), [lessons]);
  const mine = data.state?.path === "traditional" && data.state.plan ? [...data.state.plan.historyEpisodeGuids, ...data.state.plan.episodeGuids].filter(isLessonKey) : [];
  const [tab, setTab] = useState<"suggested" | "own">(mine.length ? "own" : "suggested");
  const [chosen, setChosen] = useState<string[]>(mine);
  const [review, setReview] = useState<string[] | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  // Read once, so the dates stay put while the page is open.
  const [openedAt] = useState(() => Date.now());
  const { save, saving, error } = useSavePlan(data, "traditional");
  const eyebrow = "Doctrinal path";
  if (review) return <Review order={review} setOrder={update => setReview(list => update(list ?? []))} items={items} perDay={1} eyebrow={eyebrow} unit="teaching" saving={saving} error={error} onBack={() => setReview(null)} onStart={() => save(review)} />;

  const needle = query.trim().toLowerCase();
  const matches = (title: string) => !needle || title.toLowerCase().includes(needle);
  const blocks = groups.map((group, index) => ({ ...group, first: groups.slice(0, index).reduce((sum, earlier) => sum + earlier.items.length, 0) }));
  const doneBy = (index: number) => shortDay.format(new Date(openedAt + index * 86_400_000));

  return <section className={learn.page} style={tab === "own" ? { paddingBottom: 0 } : undefined}>
    <header className={learn.header}><p className={learn.eyebrow}>{eyebrow}</p><h1>Plan your doctrinal path</h1><p className={styles.lede}>Three levels, a teaching a day. Use ours or choose your own</p></header>
    <div className={styles.segmented} style={{ marginTop: 8 }} role="tablist" aria-label="Plan">
      <button type="button" role="tab" aria-selected={tab === "suggested"} onClick={() => setTab("suggested")}>Suggested path</button>
      <button type="button" role="tab" aria-selected={tab === "own"} onClick={() => setTab("own")}>Choose your path</button>
    </div>
    {!lessons.length ? <p className={learn.muted}>The teachings are unavailable right now. Come back to plan your path.</p>
    : tab === "suggested" ? <>
      <label className={styles.search}><SearchIcon className="size-4" strokeWidth={2} aria-hidden="true" /><input type="search" placeholder="Search the teachings" aria-label="Search the teachings" value={query} onChange={event => setQuery(event.target.value)} /></label>
      <h2 className="text-[15px] font-medium">In this order</h2>
      {/* Each level opens to show its teachings and their dates; all closed to begin with. */}
      <div className={styles.box}>{blocks.filter(block => !needle || block.items.some(item => matches(item.title))).map(block => {
        const expanded = Boolean(needle) || open === block.id;
        return <div key={block.id} className={styles.series}>
          <div className={styles.seriesRow} style={{ gridTemplateColumns: "1fr" }}>
            <button type="button" className={styles.toggle} aria-expanded={expanded} onClick={() => setOpen(expanded ? null : block.id)}>
              <strong>{block.title}</strong>
              <span>{block.items.length} teachings · {doneBy(block.first)} to {doneBy(block.first + block.items.length - 1)}<ChevronDownIcon className="size-3.5" strokeWidth={2} aria-hidden="true" /></span>
            </button>
          </div>
          <div className={styles.more} data-open={expanded} inert={!expanded}><div className={styles.moreInner}>
            <ol className={styles.tracks} style={{ margin: "0 12px 12px" }}>{block.items.map((item, n) => matches(item.title) ? <li key={item.guid}><span className={styles.no}>{n + 1}</span><span>{item.title}</span><span className={styles.date}>{doneBy(block.first + n)}</span></li> : null)}</ol>
          </div></div>
        </div>;
      })}</div>
      <div className={styles.footer}>
        {error ? <p role="alert" className={learn.error}>{error}</p> : null}
        <button type="button" className={learn.primary} disabled={saving || !data.canWrite} onClick={() => save([])}>{saving ? "Saving…" : "Use this path"}<DashboardIcon name="right" size={16} /></button>
      </div>
    </> : <Picker groups={groups} chosen={chosen} setChosen={setChosen} max={lessons.length} perDay={1} unit={{ one: "teaching", many: "teachings" }} searchLabel="Search the teachings" onReview={() => setReview([...chosen])} />}
  </section>;
}
