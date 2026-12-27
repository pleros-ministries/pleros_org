"use client";

import Image from "next/image";
import { useState, type CSSProperties, type ReactNode } from "react";
import { BookOpenIcon, CheckIcon, ChevronLeftIcon, ChevronRightIcon, PlayIcon } from "lucide-react";

import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import group from "@/components/community/discipleship/discipleship-group.module.css";
import rows from "@/components/dashboard/v3/home-rows.module.css";
import learn from "@/components/sogp/learning/learning.module.css";
import paths from "@/components/sogp/learning/learning-paths.module.css";
import { PaceChoice } from "@/components/sogp/learning/pace-choice";
import sheet from "@/components/sogp/learning/podcast-sheet.module.css";
import { FOUNDATIONS_STILL, FOUNDATIONS_WIDE_STILL } from "@/lib/dashboard/library";
import { discipleshipFoundationsVideos } from "@/lib/discipleship-foundations-content";
import { getDiscipleshipJourneySeriesCards } from "@/lib/discipleship-journey-content";

import styles from "./mock.module.css";

export type View = "choose" | "switch" | "home" | "watch";

/** The real series and counts; what's been watched is sample data. */
const SERIES = [{ id: "foundations", title: "Discipleship foundations", count: discipleshipFoundationsVideos.length },
  ...getDiscipleshipJourneySeriesCards().map(card => ({ id: card.id, title: card.title.replace(" (Simple Version)", ""), count: card.videoCount }))];
const VIDEOS = discipleshipFoundationsVideos.map(video => video.title);
const art = (name: string, field: string, ink: string) => ({ "--field": field, "--ink": ink, "--art-1x": `url("/assets/dashboard/learning-cards/${name}-tile-192.webp")`, "--art-2x": `url("/assets/dashboard/learning-cards/${name}-tile-384.webp")` }) as CSSProperties;

function PathCard({ title, line, fact, look, still, onClick }: { title: string; line: string; fact: string; look: CSSProperties; still?: boolean; onClick?: () => void }) {
  return <div className={paths.slot}><div className={paths.path} style={look}>
    <button type="button" className={paths.head} onClick={onClick}>
      {still ? <span className={styles.still} aria-hidden="true"><Image src={FOUNDATIONS_STILL} alt="" fill sizes="80px" /><i><PlayIcon /></i></span> : <span className={paths.art} aria-hidden="true" />}
      <span className={paths.title}>{title}</span><span className={paths.line}>{line}</span><span className={paths.fact}>{fact}</span>
    </button>
  </div></div>;
}

/** What to watch, in the Podcast sheet's shape: series in the order tapped, and how many a day. */
function VideoSheet({ onClose, onStart }: { onClose: () => void; onStart: () => void }) {
  const [picks, setPicks] = useState(["foundations"]);
  const [pace, setPace] = useState<1 | 2>(1);
  return <ReportSheet title="Video series" onClose={onClose} footer={() => <button type="button" className={sheetStyles.primary} disabled={!picks.length} onClick={onStart}>Start watching</button>}>
    {() => <div className={sheet.options}>
      <ul className={sheet.series}>{SERIES.map(item => {
        const at = picks.indexOf(item.id);
        return <li key={item.id} data-on={at >= 0}><div className={sheet.seriesRow}>
          <span className={sheet.seriesName}><b>{item.title}</b><small>{item.count} videos</small></span>
          <button type="button" className={sheet.order} aria-pressed={at >= 0} aria-label={`${at >= 0 ? "Remove" : "Add"} ${item.title}`} onClick={() => setPicks(list => at >= 0 ? list.filter(id => id !== item.id) : [...list, item.id])}><i>{at >= 0 ? at + 1 : null}</i></button>
        </div></li>;
      })}</ul>
      <div className={styles.paceBox}><PaceChoice noun="video" value={pace} onChange={setPace} /></div>
    </div>}
  </ReportSheet>;
}

function Row({ lead, title, line, done, children, onClick }: { lead: ReactNode; title: string; line: string; done?: boolean; children?: ReactNode; onClick?: () => void }) {
  return <li className={rows.row} data-done={done ? "" : undefined}><div className={rows.main}>{lead}<button type="button" className={rows.words} onClick={onClick}><b>{title}</b><span>{line}</span></button>{children}</div></li>;
}

export function VideoPathMockup({ initial }: { initial: View }) {
  const [view, setView] = useState<View>(initial);
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState(false);
  const cards = {
    sogp: <PathCard title="Doctrinal path" line="A teaching, quiz and written response each day" fact="1 hr a day · Levels 1, 2 and 3" look={art("sogp", "#fcd9c7", "#6e2a17")} />,
    podcast: <PathCard title="Podcast" line="New episodes each day, past ones, or both" fact="From 15 min a day" look={art("podcast-sky", "#d4e8fc", "#16406e")} />,
    video: <PathCard title="Video series" line="Watch the foundations of discipleship, then more" fact={`${SERIES.reduce((sum, item) => sum + item.count, 0)} videos`} look={{ "--field": "#fbeab4", "--ink": "#5a4308" } as CSSProperties} still onClick={() => setOpen(true)} />,
  };
  const tick = <button type="button" className={rows.control} data-kind={done ? "done" : "check"} aria-label={done ? "Watched" : "Mark as watched"} onClick={() => setDone(value => !value)}><i>{done ? <CheckIcon strokeWidth={3} /> : null}</i></button>;

  if (view === "home") return <section className={styles.home}>
    <ul className={rows.list}>
      <li className={rows.pill} style={{ "--bg": "#e3eaff", "--fg": "#2f5be0" } as CSSProperties}><BookOpenIcon />Devotion</li>
      <Row lead={<span className={rows.number} style={{ background: "#e3eaff", color: "#2f5be0" }}>3</span>} title="Hearing the word" line={`${done ? "Watched · " : ""}Discipleship foundations · ${VIDEOS[2]}`} done={done} onClick={() => setView("watch")}>
        <span className={rows.pair}><button type="button" className={rows.control} data-kind="play" aria-label={`Watch ${VIDEOS[2]}`} onClick={() => setView("watch")}><i><PlayIcon /></i></button>{tick}</span>
      </Row>
    </ul>
  </section>;

  if (view === "watch") return <section className={styles.watch}>
    <button type="button" className={styles.back} onClick={() => setView("home")}><ChevronLeftIcon aria-hidden="true" />Learning</button>
    <div className={styles.player}><div><Image src={FOUNDATIONS_WIDE_STILL} alt="" fill sizes="240px" priority /><i aria-hidden="true"><PlayIcon /></i></div></div>
    <div className={styles.now}><div><h1>{VIDEOS[2]}</h1><p>Discipleship foundations · 3 of 10</p></div>
      <button type="button" className={styles.mark} data-on={done} aria-pressed={done} onClick={() => setDone(value => !value)}>{done ? <CheckIcon strokeWidth={2.6} aria-hidden="true" /> : null}{done ? "Watched" : "Mark watched"}</button></div>
    <div className={group.sectionTitle}><h2>Up next</h2></div>
    <div className={group.panel}><ul className={group.list}>{VIDEOS.slice(3, 6).map((title, index) => <li key={title} className={styles.next}><span>{index + 4}</span><b>{title}</b><ChevronRightIcon aria-hidden="true" /></li>)}</ul></div>
  </section>;

  return <section className={`${learn.page} ${learn.choicePage}`}>
    {view === "switch" ? <>
      <header className={learn.header}><h1>Your SOGP path</h1><p className={paths.lede}>You keep everything you’ve done. Switching only changes what comes next</p></header>
      <div className={paths.group}>
        <div className={paths.group}><div className={learn.sectionTitle}><h2>Your current path</h2></div>
          <PathCard title="Video series" line="Discipleship foundations" fact="Change series or pace" look={{ "--field": "#fbeab4", "--ink": "#5a4308" } as CSSProperties} still onClick={() => setOpen(true)} /></div>
        <div className={paths.group}><div className={learn.sectionTitle}><h2>Switch to another path</h2></div><div className={paths.paths}>{cards.sogp}{cards.podcast}</div></div>
      </div>
    </> : <>
      <header className={learn.header}><h1>Choose your SOGP path</h1><p className={paths.lede}>See where each one leads. You can change later</p></header>
      <div className={paths.paths}>{cards.sogp}{cards.podcast}{cards.video}</div>
    </>}
    {open ? <VideoSheet onClose={() => setOpen(false)} onStart={() => { setOpen(false); setView("watch"); }} /> : null}
  </section>;
}
