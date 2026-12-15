"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";

import { markAdvancedTeachingHeardAction } from "@/app/(site)/dashboard/library/_actions/library-actions";
import { CrumbLabel } from "@/components/dashboard/shell/breadcrumbs";
import { LessonAudioControls } from "@/components/media/lesson-audio-controls";
import { useAskAfterTeaching } from "@/components/sogp/ask-after-teaching";
import lesson from "@/components/sogp/sogp-lesson.module.css";
import { safeHtml } from "@/lib/safe-html";

const SAVE_FAILED = "Couldn’t save that. Check your connection and try again.";

type Neighbour = { lessonId: number; title: string; course: string; cdo: number } | null;

/**
 * An Advanced PPC teaching on its own page, opened from Library's Advanced PPC page. The lesson page's calm look
 * (user, 3 December 2026): its title without the course's name, the course and its place in it, the player in a
 * white panel with its listened tick, notes when the teaching has them, then Previous and Continue, which carries
 * on into the next course. Passing 90% of the audio marks it listened, as the lesson page does, and "Do you
 * have a question?" follows the first listen (Pastor, 21 October). `preview` saves nothing.
 */
export function AdvancedTeachingView({ lessonId, title, shortTitle = title, course, audioUrl, notesContent, heard, position, total, previous, next, preview = false, linkBase = "/dashboard/library/advanced-ppc/", backHref = "/dashboard/library/advanced-ppc" }: {
  lessonId: number; title: string; shortTitle?: string; course: string; audioUrl: string | null; notesContent: string | null; heard: boolean;
  position: number; total: number; previous: Neighbour; next: Neighbour; preview?: boolean; linkBase?: string; backHref?: string;
}) {
  const router = useRouter();
  // Shown at once; fresh data from the server takes over.
  const [listened, setListened] = useState(heard);
  const [seen, setSeen] = useState(heard);
  if (seen !== heard) { setSeen(heard); setListened(heard); }
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reached = useRef(heard);
  const ask = useAskAfterTeaching(preview ? { kind: "ask-pleros" } : undefined);

  // Shown at once, saved behind, rolled back with a message if it fails.
  const save = (done: boolean) => {
    const before = listened;
    setListened(done);
    setError(null);
    if (done && !before) ask.prompt({ guid: `sogp-lesson-${lessonId}`, title });
    if (preview) return;
    setPending(true);
    void markAdvancedTeachingHeardAction({ lessonId, heard: done }).catch(() => ({ ok: false as const, error: SAVE_FAILED })).then(result => {
      setPending(false);
      if (result.ok) { router.refresh(); return; }
      setListened(before);
      setError(result.error);
    });
  };

  // A one-line holding message is a status, not notes (as on the lesson page), so only real notes show.
  const notesText = (notesContent ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const hasNotes = notesText.length >= 90;

  return <section className={lesson.page}>
    <CrumbLabel href={`/dashboard/library/advanced-ppc/${lessonId}`} label={shortTitle} />
    <header className={lesson.header}>
      <h1>{shortTitle}</h1>
      <p className={lesson.sub}>{course} · Teaching {position} of {total}</p>
    </header>
    <div className={lesson.playerWrap}>
      <button type="button" className={lesson.listenToggle} aria-pressed={listened} disabled={pending} onClick={() => save(!listened)}>{listened ? <><Check className="size-3.5" aria-hidden /> Listened</> : "Mark listened"}</button>
      {audioUrl
        ? <div className="min-w-0 rounded-[12px] p-3 min-[360px]:p-3.5 sm:p-4">
          <LessonAudioControls key={audioUrl} src={audioUrl} onProgress={(seconds, duration) => {
            if (reached.current || !Number.isFinite(duration) || duration <= 0 || seconds / duration < 0.9) return;
            reached.current = true;
            if (!listened) save(true);
          }} />
        </div>
        : <p className={lesson.notice}>Teaching audio is being prepared.</p>}
    </div>
    {error ? <p role="alert" className={lesson.error}>{error}</p> : null}
    {hasNotes ? <>
      <h2 className={lesson.sectionTitle}>Notes</h2>
      <div className="prose prose-sm max-w-none leading-[1.7] text-[var(--color-text-strong)]" dangerouslySetInnerHTML={{ __html: safeHtml(notesContent) }} />
    </> : null}
    <footer className={lesson.footer}>
      {previous ? <Link className={lesson.footerBack} href={`${linkBase}${previous.lessonId}`} aria-label={`Previous teaching: ${previous.title}`}><ArrowLeft className="size-4" aria-hidden /> Previous</Link> : null}
      {next
        ? <Link className={lesson.primary} href={`${linkBase}${next.lessonId}`}>{next.course === course ? `Continue to teaching ${position + 1}` : next.cdo ? `Continue to CDO ${next.cdo}` : "Continue to the next teaching"}<ArrowRight className="size-4" aria-hidden /></Link>
        : <Link className={lesson.primary} href={backHref}>Back to Advanced PPC<ArrowRight className="size-4" aria-hidden /></Link>}
    </footer>
    {ask.ui}
  </section>;
}
