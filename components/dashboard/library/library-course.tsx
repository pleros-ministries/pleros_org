"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { markTeachingHeardAction } from "@/app/(site)/dashboard/library/_actions/library-actions";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import { courseTotals, levelLine, type LibraryLevel } from "@/lib/dashboard/library";

import styles from "./library-home.module.css";

const SAVE_FAILED = "Couldn’t save that. Check your connection and try again.";

/**
 * The Pleros Perfecting Course's own page in Library (Pastor, 12 December 2026: each section opens into its
 * own page). PPC 1 to 3 as the Homes' light rows, each folding open to its teachings, every one with a tick
 * to mark it heard wherever it was heard, open yet or not (the lesson page's save, so it counts the same).
 * `preview` keeps the ticks on the page and saves nothing.
 */
export function LibraryCourse({ levels, enrolled, preview = false }: { levels: LibraryLevel[]; enrolled: boolean; preview?: boolean }) {
  const router = useRouter();
  // Ticks shown before the server confirms them; fresh data from the server takes over.
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [seen, setSeen] = useState(levels);
  if (seen !== levels) { setSeen(levels); setTicked({}); }
  // The first level not yet finished starts open, so the page opens on where the person is.
  const [open, setOpen] = useState<Record<number, boolean>>(() => {
    const current = enrolled ? levels.find(level => level.heard < level.total) : undefined;
    return current ? { [current.level]: true } : {};
  });
  const [error, setError] = useState<string | null>(null);

  const shown = levels.map(level => {
    const teachings = level.teachings.map(item => item.key in ticked ? { ...item, heard: ticked[item.key]! } : item);
    return { ...level, teachings, heard: teachings.filter(item => item.heard).length };
  });
  const { heard, total } = courseTotals(shown);

  // Shown at once, saved behind, rolled back with a message if it fails.
  const tick = (key: string, lessonId: number, listened: boolean) => {
    setTicked(current => ({ ...current, [key]: listened }));
    setError(null);
    if (preview) return;
    void markTeachingHeardAction({ lessonId, heard: listened }).catch(() => ({ ok: false as const, error: SAVE_FAILED })).then(result => {
      if (result.ok) { router.refresh(); return; }
      setTicked(current => { const next = { ...current }; delete next[key]; return next; });
      setError(result.error);
    });
  };

  return <div className={styles.page}>
    <h1 className={styles.title}>Pleros Perfecting Course</h1>
    <p className={styles.lead}>{enrolled ? `PPC 1 to 3 · ${heard} of ${total} listened` : `PPC 1 to 3 · ${total} teachings`}</p>
    {enrolled ? null : <p className={styles.enrol} style={{ marginTop: 10 }}><Link href="/sogp/enrol">Enrol in SOGP</Link> to listen and keep track.</p>}

    <ol className={rows.list} style={{ marginTop: 18 }}>
      {shown.map(level => {
        const isOpen = Boolean(open[level.level]);
        const finished = enrolled && level.total > 0 && level.heard === level.total;
        const flip = () => setOpen(all => ({ ...all, [level.level]: !all[level.level] }));
        return <li key={level.level} className={rows.row} data-done={finished ? "" : undefined}>
          <div className={rows.main}>
            <button type="button" className={rows.words} onClick={flip}>
              <b>PPC {level.level} · {level.title}</b>
              <span>{enrolled ? levelLine(level) : `${level.total} teachings`}</span>
              {enrolled ? <span className={rows.steps} style={{ "--share": `${(level.heard / Math.max(level.total, 1)) * 100}%` } as CSSProperties}><i />{level.heard}/{level.total}</span> : null}
            </button>
            <button type="button" className={rows.control} data-kind="more" aria-expanded={isOpen} aria-label={isOpen ? `Hide PPC ${level.level}` : `Show PPC ${level.level}`} onClick={flip}><i><ChevronDownIcon strokeWidth={2.4} /></i></button>
          </div>
          <div className={rows.fold} data-open={isOpen ? "" : undefined} inert={!isOpen || undefined}><div><ul className={`${rows.subs} ${styles.subs}`}>
            {level.teachings.map((item, index) => <li key={item.key} className={styles.track} data-done={item.heard ? "" : undefined}>
              <b>{index + 1}</b>
              {item.open && item.dayNumber != null ? <Link href={`/dashboard/sogp/course/day/${item.dayNumber}`}>{item.title}</Link> : <span>{item.title}</span>}
              {enrolled && item.lessonId != null
                ? <button type="button" className={rows.control} data-kind={item.heard ? "done" : "check"} aria-label={item.heard ? `${item.title}: listened` : `Mark ${item.title} as listened`} onClick={() => tick(item.key, item.lessonId!, !item.heard)}><i>{item.heard ? <CheckIcon strokeWidth={3} /> : null}</i></button>
                : null}
            </li>)}
          </ul></div></div>
        </li>;
      })}
    </ol>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
  </div>;
}
