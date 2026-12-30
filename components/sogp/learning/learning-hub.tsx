"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { AwardIcon, CheckIcon, ChevronDownIcon, HistoryIcon, MessageCircleQuestionIcon, RefreshCcwIcon, RouteIcon, UserRoundIcon, type LucideIcon } from "lucide-react";

import { FAMILY_LOOK } from "@/components/dashboard/v3/home-look";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import home from "@/components/dashboard/v3/home-tasks.module.css";
import { Control } from "@/components/dashboard/v3/row-control";
import { saveHeard } from "@/components/dashboard/v3/save-heard";
import { useAskAfterTeaching, type QuestionRoute } from "@/components/sogp/ask-after-teaching";
import { ShareLearningProgressDialog } from "@/components/sogp/share-learning-progress-dialog";
import { SogpQueryProvider } from "@/components/sogp/sogp-query-provider";
import type { LearningHubData } from "@/lib/dashboard/learning-hub";
import { learningCount, learningHeading, minutesLeft, type LearningFold, type LearningListen } from "@/lib/dashboard/learning-today";
import { parseLessonPosition, rawLessonPosition } from "@/lib/sogp/lesson-position";
import type { LearningViewData } from "@/lib/sogp/learning-view";

import styles from "./learning-steps.module.css";

const never = () => () => undefined;
/** Where they stopped: from the server for an episode, from this device for a Doctrinal teaching. */
function usePosition(item: LearningListen | undefined) {
  const raw = useSyncExternalStore(never, () => rawLessonPosition(item?.audioUrl), () => null);
  return !item || item.listened ? null : item.position ?? parseLessonPosition(raw);
}

function Tile({ icon: Icon, bg, fg }: { icon: LucideIcon; bg: string; fg: string }) {
  return <span className={rows.tile} style={{ background: bg, color: fg }} aria-hidden="true"><Icon strokeWidth={2} /></span>;
}
function StepNumber({ value }: { value: number }) {
  return <span className={rows.number} style={{ background: FAMILY_LOOK.devotion.tile, color: FAMILY_LOOK.devotion.number }} aria-hidden="true">{value}</span>;
}
/** One of the Homes' rows: a number or an icon, the words, one round control. */
function Row({ lead, title, line, done, control, href, onOpen, tour }: { lead: ReactNode; title: string; line: ReactNode; done?: boolean; control: ReactNode; href?: string; onOpen?: () => void; tour?: string }) {
  const words = <><b>{title}</b>{typeof line === "string" ? line ? <span>{line}</span> : null : line}</>;
  return <li className={rows.row} data-done={done ? "" : undefined} data-tour={tour}><div className={rows.main}>
    {lead}
    {href ? <Link href={href} prefetch={false} className={rows.words}>{words}</Link> : <button type="button" className={rows.words} onClick={onOpen} disabled={!onOpen}>{words}</button>}
    {control}
  </div></li>;
}

/** Something to hear today: play starts it where they stopped, the tick is for one heard somewhere else. */
function ListenRow({ item, number, noun, onMark }: { item: LearningListen; number: number; noun: string; onMark: (listened: boolean) => void }) {
  const position = usePosition(item);
  const video = noun === "video", heard = video ? "Watched" : "Listened";
  const line = item.listened ? heard : position
    ? <span className={styles.progress}><i style={{ "--share": `${Math.round(position.seconds / position.duration * 100)}%` } as CSSProperties} aria-hidden="true" />{minutesLeft(position)}</span>
    : item.line;
  return <Row lead={<StepNumber value={number} />} title={item.title} line={line} done={item.listened} href={item.href}
    control={<span className={rows.pair}>
      <Control kind="play" label={`${video ? "Watch" : "Listen to"} ${item.title}`} href={item.href} />
      {item.mark ? <Control kind={item.listened ? "done" : "check"} label={item.listened ? video ? "Watched this video" : `Listened to this ${noun}` : `Mark this ${noun} as ${heard.toLowerCase()}`} onClick={() => onMark(!item.listened)} /> : null}
    </span>} />;
}

/** The level, the plan or this week's episodes, quiet at the foot and folded shut (user, 27 December 2026). */
function Fold({ fold }: { fold: LearningFold }) {
  const [open, setOpen] = useState(false);
  return <div className={styles.fold}>
    <button type="button" aria-expanded={open} onClick={() => setOpen(value => !value)}><span><b>{fold.title}</b><small>{fold.line}</small></span><ChevronDownIcon aria-hidden="true" /></button>
    <div className={rows.fold} data-open={open ? "" : undefined} inert={!open || undefined}><div>
      <ul>{fold.items.map(item => <li key={item.key} data-later={!item.done && !item.today && !item.href ? "" : undefined}>
        <em>{item.lead}</em>
        {item.href ? <Link href={item.href} prefetch={false}>{item.title}</Link> : <span>{item.title}</span>}
        {item.done ? <CheckIcon strokeWidth={3} role="img" aria-label={fold.key === "videos" ? "Watched" : "Listened"} /> : item.today ? <small>Today</small> : null}
      </li>)}</ul>
    </div></div>
  </div>;
}

/**
 * Learning (Pastor and user, 27 December 2026; mockup /preview/dashboard-v3/learning-home): a warm welcome,
 * today's steps numbered from one, then change path, ask a question, certificate and history, in the same
 * rows as the Homes. Nothing still to come is listed; the level waits folded at the foot. `children` are
 * notices that sit under the welcome.
 */
export function LearningHub({ hub, followUp, name, askRoute, children }: {
  hub: LearningHubData; followUp: LearningViewData["followUp"]; name?: string;
  /** Previews and the demo: where a question would go, so nothing is asked of the server or sent. */
  askRoute?: QuestionRoute; children?: ReactNode;
}) {
  const router = useRouter();
  const ask = useAskAfterTeaching(askRoute);
  const [heardNow, setHeardNow] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [share, setShare] = useState<"unopened" | "open" | "closed">("unopened");
  const saves = useRef<{ queue: Promise<unknown>; revision: number }>({ queue: Promise.resolve(), revision: 0 });
  // Fresh data from the server takes over once every tick is saved.
  const [seen, setSeen] = useState(hub);
  if (seen !== hub) { setSeen(hub); if (!saving) setHeardNow({}); }

  const today = hub.today ? { ...hub.today, listens: hub.today.listens.map(item => ({ ...item, listened: heardNow[item.href] ?? item.listened })) } : null;
  const count = learningCount(today);
  const started = Boolean(usePosition(today?.listens[0]));
  const heading = learningHeading({ state: hub.state, planless: hub.planless, finished: hub.finished, today, started });

  // Ticked at once, saved one after another at the latest revision, and put back with a message if it fails.
  const mark = (item: LearningListen, listened: boolean) => {
    if (!item.mark) return;
    const target = item.mark;
    setHeardNow(now => ({ ...now, [item.href]: listened }));
    setSaving(value => value + 1);
    setError(null);
    saves.current.queue = saves.current.queue.then(async () => {
      const result = await saveHeard(target, listened, saves.current.revision);
      saves.current.revision = Math.max(saves.current.revision, result.revision);
      if (result.error) { setHeardNow(now => ({ ...now, [item.href]: !listened })); setError(result.error); }
      setSaving(value => value - 1);
      router.refresh();
    });
  };

  const listens = today?.listens ?? [];
  let number = listens.length;
  const step = (title: string, line: string, part: { done: boolean; href: string }) => <Row key={title} lead={<StepNumber value={++number} />} title={title} line={part.done ? "Done" : line} done={part.done} href={part.href}
    control={<Control kind={part.done ? "done" : "go"} label={part.done ? `${title} done` : title} href={part.href} />} />;
  const linkChoice = followUp?.source === "link" && followUp.choice == null ? followUp : null;
  const about = today?.about;
  const enrolled = hub.state !== "withdrawn";
  const pathLine = hub.path === "traditional" ? "You’re on the Doctrinal path" : hub.listening ?? (hub.path === "video" ? "You’re on the Video series path" : "You’re on the Podcast path");
  const certificate = hub.certificate.available ? "Ready to download"
    : hub.path !== "traditional" && !hub.certificate.done ? "For the PPC teachings, on the Doctrinal path"
    : `${hub.certificate.done} of ${hub.certificate.total} PPC teachings done`;

  return <div className={styles.page}>
    <div className={home.hero}>
      <h1 className={home.title}>{name ? `Hello, ${name}` : "Hello"}<span>Keep growing in God’s word</span></h1>
      <p className={home.lead}>{heading.title} · {heading.line}</p>
    </div>
    {children}
    {linkChoice ? <ul className={rows.list} style={{ marginTop: 16 }}><Row tour="leader-banner" lead={<Tile icon={UserRoundIcon} bg="#efeaff" fg="#6b4fd8" />} title={`${linkChoice.name} invited you`} line="Keep them as the person who looks after you, or ask for someone else" href="/dashboard/sogp/follow-up/welcome" control={<Control kind="go" label={`Choose whether to keep ${linkChoice.name}`} href="/dashboard/sogp/follow-up/welcome" />} /></ul> : null}

    {listens.length || hub.prompt || hub.catchUp ? <ol className={rows.list} aria-label="Today" data-tour="learning-card">
      {listens.map((item, index) => <ListenRow key={item.href} item={item} number={index + 1} noun={today!.noun} onMark={listened => mark(item, listened)} />)}
      {today?.assessment ? step("Assessment", "A few questions on this teaching", today.assessment) : null}
      {today?.written ? step("Written response", "What it means for you, in your words", today.written) : null}
      {today && today.noun !== "teaching" && listens.length ? <Row lead={<StepNumber value={++number} />} title="Share what you learnt" line="A reflection card or a short video" onOpen={() => setShare("open")} control={<Control kind="share" label="Share what you learnt" onClick={() => setShare("open")} />} /> : null}
      {hub.prompt ? <Row lead={<StepNumber value={++number} />} title={hub.prompt.title} line={hub.prompt.line} href={hub.prompt.href} control={<Control kind="go" label={hub.prompt.title} href={hub.prompt.href} />} /> : null}
      {hub.catchUp ? <Row lead={<Tile icon={RefreshCcwIcon} bg="#fdf0dc" fg="#8a4b08" />} title={`${hub.catchUp.count} ${hub.catchUp.count === 1 ? "teaching" : "teachings"} from earlier`} line={`${hub.catchUp.days.join(", ")} · do ${hub.catchUp.count === 1 ? "it" : "them"} any time`} href={hub.catchUp.href} control={<Control kind="go" label="Catch up" href={hub.catchUp.href} />} /> : null}
    </ol> : null}
    {error ? <p role="alert" className={rows.error}>{error}</p> : null}

    <ul className={rows.list} aria-label="Your learning" data-tour="your-path">
      <li className={rows.pill} aria-hidden="true" style={{ "--bg": "#fff1d6", "--fg": "#8a5300" } as CSSProperties}>Your learning</li>
      {enrolled && hub.path ? <Row lead={<Tile icon={RouteIcon} bg="#e9efff" fg="#2f5be0" />} title="Change path" line={pathLine} href="/dashboard/sogp/path" control={<Control kind="go" label="Change path" href="/dashboard/sogp/path" />} /> : null}
      {about && enrolled
        ? <Row lead={<Tile icon={MessageCircleQuestionIcon} bg="#e1f1ff" fg="#1877c9" />} title="Ask a question" line="About anything you’re learning" onOpen={() => ask.open(about)} control={<Control kind="go" label="Ask a question" onClick={() => ask.open(about)} />} />
        : <Row lead={<Tile icon={MessageCircleQuestionIcon} bg="#e1f1ff" fg="#1877c9" />} title="Ask a question" line="About anything you’re learning" href="/dashboard/community/ask" control={<Control kind="go" label="Ask a question" href="/dashboard/community/ask" />} />}
      <Row lead={<Tile icon={AwardIcon} bg="#fff1d6" fg="#8a5300" />} title="Certificate" line={certificate} href="/dashboard/sogp/readiness" control={<Control kind="go" label="Certificate" href="/dashboard/sogp/readiness" />} />
      {hub.state === "start" ? null : <Row lead={<Tile icon={HistoryIcon} bg="#eceef2" fg="#3d4553" />} title="History" line="What you’ve finished so far" href="/dashboard/sogp/history" control={<Control kind="go" label="History" href="/dashboard/sogp/history" />} />}
    </ul>

    {hub.folds.length ? <div className={styles.folds}>{hub.folds.map(fold => <Fold key={fold.key} fold={fold} />)}</div> : null}
    {hub.state === "completed" && !hub.finished && count.total ? <p className={styles.note}>Your cohort has ended. Carry on at your own pace</p> : null}

    {ask.ui}
    {share === "unopened" ? null : <SogpQueryProvider><ShareLearningProgressDialog open={share === "open"} onOpenChange={value => { if (!value) setShare("closed"); }} track="sogp" /></SogpQueryProvider>}
  </div>;
}
