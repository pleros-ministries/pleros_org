"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";

import { removeBibleReadingLogAction, saveBibleReadingLogAction, savePrayerOtherTimeAction, togglePrayerWatchAttendanceAction } from "@/app/_actions/prayer-watch-actions";
import { BIBLE_BOOKS, getBibleBook } from "@/lib/bible-reading";
import { PRAYER_WATCH_SESSIONS } from "@/lib/prayer-watch";
import { PRAYER_WATCH_ANOTHER_TIME, prayerTimeLabel, prayerTimeOf, prayerTimeProblem, prayerTimeStart } from "@/lib/prayer-watch-session";
import styles from "./daily-report-sections.module.css";

/**
 * Devotion entries filled in place on My reports (user, 18 October): Prayer
 * Watch sessions toggle where you are, Bible reading saves from a small form.
 * Both use the same actions as the Prayer Watch page.
 */

/**
 * Optimistic (user request, 20 October): a tap shows at once and reports up
 * through `onChange`, so the report row updates without waiting; a failed save
 * rolls it back and says so. Nothing locks while saving.
 *
 * "Another time" (user request, 20 October, for people who miss Prayer Watch):
 * add the times you actually prayed, each from a start to an end (user, 26 December 2026). While any time is saved the day keeps its
 * `unspecified` session, which is what every attendance count reads.
 */
export function PrayerWatchInline({ date, attended, times: initialTimes = [], disabled, onChange }: {
  date: string; attended: string[]; times?: string[]; disabled: boolean;
  /** The day's sessions and times after every change, for the report row. */
  onChange?: (sessions: string[], times: string[]) => void;
}) {
  const router = useRouter();
  const [on, setOn] = useState(() => new Set(attended));
  const [times, setTimes] = useState<string[]>(() => [...initialTimes].sort());
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  // The latest values, so a rollback after several quick taps undoes only its own change.
  const current = useRef({ on, times });
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();
  const another = PRAYER_WATCH_ANOTHER_TIME.id as string;
  function apply(next: { on: Set<string>; times: string[] }) {
    current.current = next; setOn(next.on); setTimes(next.times); onChange?.([...next.on], next.times);
  }
  function failed(message: string, undo: () => { on: Set<string>; times: string[] }) {
    setError(message); apply(undo());
  }
  function toggle(session: string) {
    const was = current.current.on.has(session);
    const next = new Set(current.current.on); if (was) next.delete(session); else next.add(session);
    apply({ ...current.current, on: next });
    setError(null);
    start(async () => {
      const form = new FormData();
      form.set("date", date); form.set("session", session); form.set("attended", String(was));
      const result = await togglePrayerWatchAttendanceAction({ error: null }, form).catch(() => ({ error: "That couldn’t be saved. Try again." }));
      if (result.error) return failed(result.error, () => { const back = new Set(current.current.on); if (was) back.add(session); else back.delete(session); return { ...current.current, on: back }; });
      router.refresh();
    });
  }
  function changeTime(time: string, remove: boolean) {
    // Adding the same start again corrects its end.
    const replaced = remove ? [] : current.current.times.filter(item => prayerTimeStart(item) === prayerTimeStart(time));
    const nextTimes = remove ? current.current.times.filter(item => item !== time) : [...current.current.times.filter(item => !replaced.includes(item)), time].sort();
    const nextOn = new Set(current.current.on); if (nextTimes.length) nextOn.add(another); else nextOn.delete(another);
    apply({ on: nextOn, times: nextTimes });
    setError(null); if (!remove) { setFrom(""); setTo(""); }
    start(async () => {
      const result = await savePrayerOtherTimeAction({ date, time: prayerTimeStart(time), end: time.split("-")[1], remove }).catch(() => ({ error: "That couldn’t be saved. Try again." }));
      if (result.error) return failed(result.error, () => {
        const times = remove ? [...new Set([...current.current.times, time])].sort() : [...current.current.times.filter(item => item !== time), ...replaced].sort();
        const back = new Set(current.current.on); if (times.length) back.add(another); else back.delete(another);
        return { on: back, times };
      });
      router.refresh();
    });
  }
  // A day ticked as "another time" before times existed has the session but no time.
  const untimed = on.has(another) && !times.length;
  return <div className={styles.inlineForm}>
    <p className={styles.hint}>Tap each session you joined, live or as a replay.</p>
    <div className={styles.sessionRow}>
      {PRAYER_WATCH_SESSIONS.map(session => <button key={session.id} type="button" aria-pressed={on.has(session.id)} disabled={disabled} onClick={() => toggle(session.id)} className={styles.sessionChip}>
        <span>{session.label}</span><span className={styles.meta}>{session.time}</span>
      </button>)}
    </div>
    <div className={styles.otherTimes}>
      {/* Replays count above, so this is for other times of prayer, not missed sessions (Pastor, 22 October). */}
      <span className={styles.otherTitle}>Add other times of prayer</span>
      <span className={styles.meta}>Any time you prayed besides the sessions above.</span>
      {times.length || untimed ? <div className={styles.timeChips}>
        {times.map(time => <button key={time} type="button" className={styles.timeChip} disabled={disabled} onClick={() => changeTime(time, true)} aria-label={`Remove ${prayerTimeLabel(time)}`}>{prayerTimeLabel(time)}<span aria-hidden="true">×</span></button>)}
        {untimed ? <button type="button" className={styles.timeChip} disabled={disabled} onClick={() => toggle(another)} aria-label="Remove another time">Another time<span aria-hidden="true">×</span></button> : null}
      </div> : null}
      <form className={styles.timeAdd} noValidate onSubmit={event => {
        event.preventDefault();
        const problem = prayerTimeProblem(from, to);
        if (problem) setError(problem); else changeTime(prayerTimeOf(from, to), false);
      }}>
        <label><span>Start</span><input type="time" value={from} disabled={disabled} onChange={event => setFrom(event.target.value)} /></label>
        <label><span>End</span><input type="time" value={to} disabled={disabled} onChange={event => setTo(event.target.value)} /></label>
        <button type="submit" className={styles.done} disabled={disabled || !from || !to}>Add</button>
      </form>
    </div>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
  </div>;
}

export function BibleReadingInline({ date, initial, disabled, onSaved }: { date: string; initial: { chapters: number; book: string; chapter: number } | null; disabled: boolean; onSaved?: () => void }) {
  const router = useRouter();
  const [chapters, setChapters] = useState(initial ? String(initial.chapters) : "");
  const [book, setBook] = useState(initial?.book ?? "");
  const [chapter, setChapter] = useState(initial ? String(initial.chapter) : "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  const max = getBibleBook(book)?.chapters;
  return <form className={styles.inlineForm} onSubmit={event => {
    event.preventDefault();
    setError(null); setSaved(false);
    start(async () => {
      const form = new FormData();
      form.set("date", date); form.set("chaptersRead", chapters); form.set("currentBook", book); form.set("currentChapter", chapter);
      const result = await saveBibleReadingLogAction({ error: null }, form);
      if (result.error) { setError(result.error); return; }
      setSaved(true); router.refresh(); onSaved?.();
    });
  }}>
    <div className={styles.fieldRow}>
      <label className={styles.field}><span>Chapters read</span><input type="number" inputMode="numeric" min={1} max={150} required value={chapters} onChange={event => setChapters(event.target.value)} disabled={disabled || pending} /></label>
    </div>
    <div className={styles.fieldRow}>
      <label className={styles.field} style={{ flex: 2 }}><span>Now reading</span>
        <select required value={book} onChange={event => setBook(event.target.value)} disabled={disabled || pending}>
          <option value="" disabled>Choose a book</option>
          {BIBLE_BOOKS.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}
        </select>
      </label>
      <label className={styles.field}><span>Chapter</span><input type="number" inputMode="numeric" min={1} max={max ?? 150} required value={chapter} onChange={event => setChapter(event.target.value)} disabled={disabled || pending} /></label>
    </div>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    <div className={styles.rowActions}>
      {saved ? <span className={styles.meta}>Saved</span>
        : initial ? <button type="button" className={styles.quiet} disabled={disabled || pending} onClick={() => {
          // A reading logged by mistake comes off (user, 2 December 2026).
          setError(null);
          start(async () => {
            const result = await removeBibleReadingLogAction({ date }).catch(() => ({ error: "That couldn’t be removed. Try again." }));
            if (result.error) { setError(result.error); return; }
            router.refresh(); onSaved?.();
          });
        }}>Remove this reading</button> : <span />}
      <button type="submit" className={styles.done} disabled={disabled || pending}>{pending ? "Saving…" : "Save reading"}</button>
    </div>
  </form>;
}
