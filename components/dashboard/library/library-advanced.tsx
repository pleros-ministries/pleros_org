"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronDownIcon } from "lucide-react";

import { markAdvancedTeachingHeardAction } from "@/app/(site)/dashboard/library/_actions/library-actions";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import { advancedCourses, levelLine, teachingCount, type AdvancedTeaching } from "@/lib/dashboard/library";

import { AdvancedSogpNotify } from "./advanced-sogp-notify";
import styles from "./library-home.module.css";

const SAVE_FAILED = "Couldn’t save that. Check your connection and try again.";

/**
 * Advanced PPC's own page in Library (Pastor, 12 December 2026). It is PPC 5 (Pastor, 11 December 2026): level 5's
 * published teachings, in their CDO courses (14 December 2026) as the Homes' light rows, each folding open to its
 * numbered teachings, as the Pleros Perfecting Course's page does with its levels. Each teaching opens its own page
 * and has a tick to mark it listened wherever it was heard. Until a teaching is published it says Coming soon and offers to tell
 * the person when it's ready. Someone not enrolled sees the titles and a way to enrol. `preview` saves nothing;
 * `linkBase` points each teaching somewhere else (the preview).
 */
export function LibraryAdvanced({ teachings, enrolled, registered, preview = false, linkBase = "/dashboard/library/advanced-ppc/" }: {
  teachings: AdvancedTeaching[]; enrolled: boolean; registered: boolean; preview?: boolean; linkBase?: string;
}) {
  const router = useRouter();
  // Ticks shown before the server confirms them; fresh data from the server takes over.
  const [ticked, setTicked] = useState<Record<number, boolean>>({});
  const [seen, setSeen] = useState(teachings);
  if (seen !== teachings) { setSeen(teachings); setTicked({}); }
  const [error, setError] = useState<string | null>(null);
  // Which courses are open: null until the person folds one, when the first course not yet finished is open.
  const [open, setOpen] = useState<Set<number> | null>(null);

  if (!teachings.length) return <div className={styles.page}>
    <h1 className={styles.title}>Advanced PPC</h1>
    <p className={styles.lead}>PPC 5 · for those who’ve finished PPC 1 to 3</p>
    <div className={rows.list} style={{ marginTop: 18 }}><div className={rows.row}><div className={rows.main}><div className={rows.words}>
      <b>Coming soon</b>
      <span>The recordings are being prepared</span>
      <div className={styles.notify}><AdvancedSogpNotify initialRegistered={registered} variant="quiet" /></div>
    </div></div></div></div>
  </div>;

  const shown = teachings.map(item => item.lessonId in ticked ? { ...item, heard: ticked[item.lessonId]! } : item);
  const heard = shown.filter(item => item.heard).length;
  const courses = advancedCourses(shown);
  const firstOpen = enrolled ? (courses.find(course => course.heard < course.total)?.cdo ?? null) : null;

  // Shown at once, saved behind, rolled back with a message if it fails.
  const tick = (lessonId: number, listened: boolean) => {
    setTicked(current => ({ ...current, [lessonId]: listened }));
    setError(null);
    if (preview) return;
    void markAdvancedTeachingHeardAction({ lessonId, heard: listened }).catch(() => ({ ok: false as const, error: SAVE_FAILED })).then(result => {
      if (result.ok) { router.refresh(); return; }
      setTicked(current => { const next = { ...current }; delete next[lessonId]; return next; });
      setError(result.error);
    });
  };

  return <div className={styles.page}>
    <h1 className={styles.title}>Advanced PPC</h1>
    <p className={styles.lead}>{enrolled ? `PPC 5 · ${heard} of ${shown.length} listened` : `PPC 5 · ${teachingCount(shown.length)}`}</p>
    {enrolled ? null : <p className={styles.enrol} style={{ marginTop: 10 }}><Link href="/sogp/enrol">Enrol in SOGP</Link> to listen and keep track.</p>}

    <ol className={rows.list} style={{ marginTop: 18 }}>
      {courses.map(course => {
        const isOpen = open === null ? course.cdo === firstOpen : open.has(course.cdo);
        const finished = enrolled && course.heard === course.total;
        const name = course.cdo ? `CDO ${course.cdo} · ${course.title}` : course.title;
        const flip = () => setOpen(current => {
          const next = new Set(current ?? (firstOpen === null ? [] : [firstOpen]));
          if (next.has(course.cdo)) next.delete(course.cdo); else next.add(course.cdo);
          return next;
        });
        return <li key={course.cdo} className={rows.row} data-done={finished ? "" : undefined}>
          <div className={rows.main}>
            <button type="button" className={rows.words} onClick={flip}>
              <b>{name}</b>
              <span>{enrolled ? levelLine(course) : teachingCount(course.total)}</span>
              {enrolled ? <span className={rows.steps} style={{ "--share": `${(course.heard / Math.max(course.total, 1)) * 100}%` } as CSSProperties}><i />{course.heard}/{course.total}</span> : null}
            </button>
            <button type="button" className={rows.control} data-kind="more" aria-expanded={isOpen} aria-label={isOpen ? `Hide ${course.title}` : `Show ${course.title}`} onClick={flip}><i><ChevronDownIcon strokeWidth={2.4} /></i></button>
          </div>
          <div className={rows.fold} data-open={isOpen ? "" : undefined} inert={!isOpen || undefined}><div><ul className={`${rows.subs} ${styles.subs}`}>
            {course.teachings.map((item, index) => <li key={item.lessonId} className={styles.track} data-done={enrolled && item.heard ? "" : undefined}>
              <b>{index + 1}</b>
              {enrolled ? <Link href={`${linkBase}${item.lessonId}`}>{item.shortTitle}</Link> : <span>{item.shortTitle}</span>}
              {enrolled
                ? <button type="button" className={rows.control} data-kind={item.heard ? "done" : "check"} aria-label={item.heard ? `${item.title}: listened` : `Mark ${item.title} as listened`} onClick={() => tick(item.lessonId, !item.heard)}><i>{item.heard ? <CheckIcon strokeWidth={3} /> : null}</i></button>
                : null}
            </li>)}
          </ul></div></div>
        </li>;
      })}
    </ol>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
  </div>;
}
