"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CheckIcon } from "lucide-react";

import { markAdvancedTeachingHeardAction } from "@/app/(site)/dashboard/library/_actions/library-actions";

import rows from "@/components/dashboard/v3/home-rows.module.css";
import type { AdvancedTeaching } from "@/lib/dashboard/library";

import { AdvancedSogpNotify } from "./advanced-sogp-notify";
import styles from "./library-home.module.css";

const SAVE_FAILED = "Couldn’t save that. Check your connection and try again.";

/**
 * Advanced PPC's own page in Library (Pastor, 12 December 2026). It is PPC 5 (Pastor, 11 December 2026): level 5's
 * published teachings, numbered, each opening its own page, with a tick to mark it listened wherever it was heard,
 * as on the Pleros Perfecting Course's page. Until a teaching is published it says Coming soon and offers to tell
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
    <p className={styles.lead}>{enrolled ? `PPC 5 · ${heard} of ${shown.length} listened` : `PPC 5 · ${shown.length} teachings`}</p>
    {enrolled ? null : <p className={styles.enrol} style={{ marginTop: 10 }}><Link href="/sogp/enrol">Enrol in SOGP</Link> to listen and keep track.</p>}

    <div className={`${rows.row} ${styles.teachingList}`} data-done={enrolled && heard === shown.length ? "" : undefined}>
      <ol className={styles.teachings}>
        {shown.map((item, index) => <li key={item.lessonId} className={styles.track} data-done={enrolled && item.heard ? "" : undefined}>
          <b>{index + 1}</b>
          {enrolled ? <Link href={`${linkBase}${item.lessonId}`}>{item.title}</Link> : <span>{item.title}</span>}
          {enrolled
            ? <button type="button" className={rows.control} data-kind={item.heard ? "done" : "check"} aria-label={item.heard ? `${item.title}: listened` : `Mark ${item.title} as listened`} onClick={() => tick(item.lessonId, !item.heard)}><i>{item.heard ? <CheckIcon strokeWidth={3} /> : null}</i></button>
            : null}
        </li>)}
      </ol>
    </div>
    {error ? <p role="alert" className={styles.error}>{error}</p> : null}
  </div>;
}
