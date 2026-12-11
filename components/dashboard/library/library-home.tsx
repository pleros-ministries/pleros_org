"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type CSSProperties } from "react";
import { CheckIcon, ChevronDownIcon, CompassIcon, LayersIcon, LockIcon, MountainIcon, PlayIcon, ScrollTextIcon, type LucideIcon } from "lucide-react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import cards from "@/components/sogp/learning/learning-cards.module.css";
import { artStyle } from "@/components/sogp/learning/other-learning";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import type { DiscipleshipJourneySeriesCard, DiscipleshipJourneyVideoItem } from "@/lib/discipleship-journey-content";
import { levelLine, type LibraryLevel } from "@/lib/dashboard/library";
import { beVietnamPro, sen } from "@/lib/fonts";

import { AdvancedSogpNotify } from "./advanced-sogp-notify";
import styles from "./library-home.module.css";

/** Each PPC level's tile, in the Homes' crisp colours. */
const LEVEL_LOOK: Record<number, { bg: string; fg: string; icon: LucideIcon }> = {
  1: { bg: "#e9efff", fg: "#2f5be0", icon: CompassIcon },
  2: { bg: "#efeaff", fg: "#6b4fd8", icon: ScrollTextIcon },
  3: { bg: "#e2f3ea", fg: "#1f7a4d", icon: LayersIcon },
};
/** A short line for each video series, under its count. */
const SERIES_LINE: Record<string, string> = {
  "most-important-questions": "Salvation, healing, the local church",
  "gospel-answers-simple": "The simple version",
  "discover-purpose": "What is God’s purpose?",
};
/** The brighter sky podcast colourway (DESIGN.md: the slate read gloomy). */
const PODCAST_SKY = { backgroundColor: "#d4e8fc", color: "#16406e", "--art-1x": "url(\"/assets/dashboard/learning-cards/podcast-sky-tile-192.webp\")", "--art-2x": "url(\"/assets/dashboard/learning-cards/podcast-sky-tile-384.webp\")" } as CSSProperties;
/**
 * A Drive thumbnail. Google sometimes refuses a burst of them, so a failed one is asked for once more,
 * then left as the tile's quiet grey rather than a broken image.
 */
function Thumb({ src }: { src: string }) {
  const [attempt, setAttempt] = useState(0);
  if (attempt > 1) return null;
  return <Image key={attempt} src={attempt ? src.replace(/=w(\d+)$/, (_, width: string) => `=w${Number(width) + 1}`) : src} alt="" fill sizes="132px" unoptimized
    onError={() => window.setTimeout(() => setAttempt(value => value + 1), attempt ? 0 : 1200)} />;
}

const SAVE_FAILED = "Couldn’t save that. Check your connection and try again.";

/**
 * Library (Pastor, 11 December 2026; mockup /preview/dashboard-v3/library): all our resources in one place.
 * The perfecting course first, PPC 1 to 3, each opening to its teachings with a tick to mark one heard
 * wherever it was heard (the same save as the lesson page's Mark listened, so it counts the same). Then
 * Advanced PPC, coming soon; the discipleship foundations and the other video series; then the podcast
 * and the Welcome Pack as learning cards.
 */
export function LibraryHome({ levels, enrolled, advancedInterest, series }: { levels: LibraryLevel[]; enrolled: boolean; advancedInterest: boolean; series: DiscipleshipJourneySeriesCard[] }) {
  const router = useRouter();
  // Ticks shown before the server confirms them; fresh data from the server takes over.
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [seen, setSeen] = useState(levels);
  if (seen !== levels) { setSeen(levels); setTicked({}); }
  const [open, setOpen] = useState<Record<number, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [video, setVideo] = useState<DiscipleshipJourneyVideoItem | null>(null);

  const shown = levels.map(level => {
    const teachings = level.teachings.map(item => item.key in ticked ? { ...item, heard: ticked[item.key]! } : item);
    return { ...level, teachings, heard: teachings.filter(item => item.heard).length };
  });
  const all = shown.reduce((sum, level) => sum + level.total, 0), heard = shown.reduce((sum, level) => sum + level.heard, 0);

  const tick = (key: string, dayNumber: number, listened: boolean) => {
    setTicked(current => ({ ...current, [key]: listened }));
    setError(null);
    void fetch(`/api/sogp/course/day/${dayNumber}/progress`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ signal: "audio", done: listened }) })
      .then(response => response.ok).catch(() => false).then(ok => {
        if (ok) { router.refresh(); return; }
        setTicked(current => { const next = { ...current }; delete next[key]; return next; });
        setError(SAVE_FAILED);
      });
  };

  return <div className={styles.page}>
    <h1 className={styles.title}>Library</h1>
    <p className={styles.lead}>All our resources in one place</p>

    <section className={styles.section} aria-labelledby="ppc-heading">
      <div className={styles.head}><h2 id="ppc-heading">The perfecting course</h2>{enrolled ? <p>{heard} of {all} listened</p> : null}</div>
      {enrolled ? null : <p className={styles.enrol}>The teachings of SOGP, PPC 1 to 3. <Link href="/sogp/enrol">Enrol in SOGP</Link> to listen and keep track.</p>}
      <ol className={rows.list} style={{ marginTop: 0 }}>
        {shown.map(level => {
          const look = LEVEL_LOOK[level.level]!, Icon = look.icon, isOpen = Boolean(open[level.level]);
          const finished = enrolled && level.total > 0 && level.heard === level.total;
          const flip = () => setOpen(all => ({ ...all, [level.level]: !all[level.level] }));
          return <li key={level.level} className={rows.row} data-done={finished ? "" : undefined}>
            <div className={rows.main}>
              <span className={rows.tile} style={{ background: look.bg, color: look.fg }} aria-hidden="true"><Icon strokeWidth={2} /></span>
              <button type="button" className={rows.words} onClick={flip}>
                <b>PPC {level.level} · {level.title}</b>
                <span>{enrolled ? levelLine(level) : `${level.total} teachings`}</span>
                {enrolled ? <span className={rows.steps} style={{ "--share": `${(level.heard / Math.max(level.total, 1)) * 100}%` } as CSSProperties}><i />{level.heard}/{level.total}</span> : null}
              </button>
              <button type="button" className={rows.control} data-kind="more" aria-expanded={isOpen} aria-label={isOpen ? `Hide PPC ${level.level}` : `Show PPC ${level.level}`} onClick={flip}><i><ChevronDownIcon strokeWidth={2.4} /></i></button>
            </div>
            <div className={rows.fold} data-open={isOpen ? "" : undefined} inert={!isOpen || undefined}><div><ul className={rows.subs}>
              {level.teachings.map((item, index) => <li key={item.key} className={styles.track} data-done={item.heard ? "" : undefined}>
                <b>{index + 1}</b>
                {item.open && item.dayNumber != null ? <Link href={`/dashboard/sogp/course/day/${item.dayNumber}`}>{item.title}</Link> : <span>{item.title}</span>}
                {!enrolled ? null : item.open && item.dayNumber != null
                  ? <button type="button" className={rows.control} data-kind={item.heard ? "done" : "check"} aria-label={item.heard ? `${item.title}: listened` : `Mark ${item.title} as listened`} onClick={() => tick(item.key, item.dayNumber!, !item.heard)}><i>{item.heard ? <CheckIcon strokeWidth={3} /> : null}</i></button>
                  : item.heard ? <span className={rows.control} data-kind="done" aria-label="Listened"><i><CheckIcon strokeWidth={3} /></i></span>
                  : <span className={styles.locked} aria-label="Not open yet"><LockIcon /></span>}
              </li>)}
            </ul></div></div>
          </li>;
        })}
        {/* Advanced PPC is PPC 5 (Pastor, 11 December 2026); its recordings are coming soon. */}
        <li className={rows.row}>
          <div className={rows.main}>
            <span className={rows.tile} style={{ background: "#fde8f1", color: "#c23a7a" }} aria-hidden="true"><MountainIcon strokeWidth={2} /></span>
            <div className={rows.words}>
              <b>Advanced PPC · PPC 5</b>
              <span>For those who’ve finished PPC 1 to 3</span>
              <span className={styles.caveat}>Coming soon</span>
              <div className={styles.notify}><AdvancedSogpNotify initialRegistered={advancedInterest} variant="quiet" /></div>
            </div>
          </div>
        </li>
      </ol>
      {error ? <p role="alert" className={styles.error}>{error}</p> : null}
    </section>

    {/* The ten discipleship foundation videos (Pastor and user, 11 December 2026), each playing here. */}
    <section className={styles.section} aria-labelledby="foundations-heading">
      <div className={styles.head}><h2 id="foundations-heading">Discipleship foundations</h2><Link href="/dashboard/discipleship-journey" className={styles.seeAll}>See all {discipleshipFoundationsVideos.length}</Link></div>
      <ol className={styles.strip}>
        {discipleshipFoundationsVideos.map((item, index) => <li key={item.id}><button type="button" className={styles.tileVideo} onClick={() => setVideo(item)}>
          <span className={styles.portrait}><Thumb src={item.thumbnailSrc.replace(/=w\d+$/, "=w400")} /><i aria-hidden="true"><PlayIcon /></i></span>
          <b>{index + 1}. {item.title}</b>
        </button></li>)}
      </ol>
    </section>

    {series.length ? <section className={styles.section} aria-labelledby="series-heading">
      <div className={styles.head}><h2 id="series-heading">Video series</h2></div>
      <div className={cards.grid}>
        {series.map((card, index) => <Link key={card.id} href={card.href} className={styles.videoCard} data-wide={index === 0 ? "" : undefined}>
          <span className={styles.thumb}>{card.thumbnailSrc ? <Image src={card.thumbnailSrc} alt="" fill sizes="(max-width: 560px) 100vw, 560px" unoptimized /> : null}<i aria-hidden="true"><PlayIcon /></i></span>
          <span className={styles.cardBody}><b>{card.title.replace(" (Simple Version)", "")}</b><span>{card.videoCount} videos{SERIES_LINE[card.id] ? ` · ${SERIES_LINE[card.id]}` : ""}</span></span>
        </Link>)}
      </div>
    </section> : null}

    {/* The learning-card family (user, 11 December 2026): each card its field under the paper grain. */}
    <section className={styles.section} aria-labelledby="more-heading">
      <div className={styles.head}><h2 id="more-heading">More resources</h2></div>
      <div className={cards.grid}>
        <Link href="/dashboard/podcast" className={cards.card} style={PODCAST_SKY}>
          <span className={cards.art} aria-hidden="true" />
          <div className={cards.top}><span className={cards.tag}>Daily episodes</span><h3>Pleros Podcast</h3></div>
          <p className={cards.meta}>Daily devotional teaching</p>
        </Link>
        <Link href="/dashboard/welcomepack" className={cards.card} style={artStyle("welcome")}>
          <span className={cards.art} aria-hidden="true" />
          <div className={cards.top}><span className={cards.tag}>Start here</span><h3>Welcome Pack</h3></div>
          <p className={cards.meta}>Orientation, audiobook, gifts</p>
        </Link>
      </div>
    </section>

    <Dialog open={Boolean(video)} onOpenChange={next => { if (!next) setVideo(null); }}>
      <DialogContent className="gap-3 p-4" style={beVietnamPro.style}>
        <DialogTitle className="text-[17px] font-medium leading-[24px] tracking-[-0.02em]" style={sen.style}>{video?.title ?? ""}</DialogTitle>
        {video ? <div className={styles.player} data-portrait={video.orientation === "portrait" ? "" : undefined}>
          {/\.(mp4|webm|ogg)(\?|$)/i.test(video.href) || video.href.includes(".ufs.sh/f/")
            ? <video src={video.href} title={video.title} controls autoPlay playsInline preload="metadata" />
            : <iframe src={video.href} title={video.title} allow="autoplay; fullscreen" allowFullScreen />}
        </div> : null}
      </DialogContent>
    </Dialog>
  </div>;
}
