import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRightIcon, HeadphonesIcon, PlayIcon } from "lucide-react";

import group from "@/components/community/discipleship/discipleship-group.module.css";
import monthStyles from "@/components/dashboard/month/month-calendar.module.css";
import type { PastLearning, PastLevel } from "@/lib/sogp/past-learning";

export type HistoryView = "sogp" | "month";

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const short = (dateKey: string) => dayMonth.format(new Date(`${dateKey}T00:00:00.000Z`));
const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

function Chip({ bg, fg, children }: { bg: string; fg: string; children: ReactNode }) {
  return <span className="grid size-9 shrink-0 place-items-center rounded-full text-[13px] font-medium [&>svg]:size-[17px]" style={{ background: bg, color: fg }} aria-hidden="true">{children}</span>;
}

function Row({ href, chip, title, meta }: { href: string; chip: ReactNode; title: string; meta: string }) {
  return <li><Link href={href} className={group.row}>
    {chip}
    <span className={group.rowCopy}><span className={group.rowTitle}>{title}</span><span className={group.rowMeta}>{meta}</span></span>
    <ChevronRightIcon className={`${group.chev} size-4`} strokeWidth={2} aria-hidden="true" />
  </Link></li>;
}

/** The two ways in (user, 10 December 2026): by the SOGP you completed, or by month. */
function Toggle({ view }: { view: HistoryView }) {
  const item = (key: HistoryView, label: string) => <Link href={key === "sogp" ? "/dashboard/sogp/history" : "/dashboard/sogp/history?view=month"} scroll={false} replace role="tab" aria-selected={view === key}
    className={`grid h-8 flex-1 place-items-center rounded-[8px] text-[13px] font-medium transition-[background-color,color,box-shadow] duration-200 ${view === key ? "bg-white text-(--color-community-ink) shadow-[0_1px_2px_rgba(16,24,40,0.12)]" : "text-(--color-text-muted)"}`}>{label}</Link>;
  return <div className="flex rounded-[10px] bg-[#eceef2] p-[3px]" role="tablist" aria-label="Show your history">{item("sogp", "By SOGP")}{item("month", "By month")}</div>;
}

const levelMeta = (level: PastLevel) => `${level.done} of ${plural(level.total, "teaching")}${level.finishedOn ? ` · finished ${short(level.finishedOn)}` : ""}`;

/** History: what you completed in SOGP, by level, the podcast and videos, or month by month. */
export function LearningHistoryView({ history, view }: { history: PastLearning; view: HistoryView }) {
  const doctrinalDone = history.levels.reduce((sum, level) => sum + level.done, 0);
  const doctrinalTotal = history.levels.reduce((sum, level) => sum + level.total, 0);
  const nothing = !history.levels.length && !history.podcast.episodes && !history.videos.watched;
  return <section className={monthStyles.page}>
    <header>
      <h1>Your history</h1>
      <p className={group.sub}>What you completed in SOGP</p>
    </header>
    <Toggle view={view} />

    {view === "month"
      ? <div className={group.panel}><ul className={group.list}>{history.months.map(month => <Row key={month.key}
          href={month.key === history.months[0]?.key ? "/dashboard/sogp/month" : `/dashboard/sogp/month?month=${month.key}`}
          chip={<Chip bg="#e4ebfd" fg="#2331ae"><span className="text-[11px]">{month.name.slice(0, 3)}</span></Chip>}
          title={month.name} meta={month.daysLearnt ? `${plural(month.daysLearnt, "day")} learnt` : "Prayer Watch and Bible reading"} />)}</ul></div>
      : nothing ? <p className={`${group.panel} ${group.empty}`}>Nothing yet. The teachings, episodes and videos you finish will show here.</p>
      : <>
        {history.levels.length ? <>
          <div className={group.sectionTitle}><h2>Doctrinal path</h2><span className={group.rowMeta}>{doctrinalDone} of {doctrinalTotal} done</span></div>
          <div className={group.panel}><ul className={group.list}>{history.levels.map(level => <Row key={level.level}
            href={`/dashboard/sogp/history/level/${level.level}`}
            chip={<Chip bg="#fde3cf" fg="#6b3410">{level.level}</Chip>}
            title={`Level ${level.level} · ${level.title}`} meta={levelMeta(level)} />)}</ul></div>
        </> : null}
        {history.podcast.episodes ? <>
          <div className={group.sectionTitle}><h2>Podcast</h2><span className={group.rowMeta}>{plural(history.podcast.episodes, "episode")}</span></div>
          <div className={group.panel}><ul className={group.list}><Row href="/dashboard/podcast"
            chip={<Chip bg="#d4e8fc" fg="#16406e"><HeadphonesIcon /></Chip>}
            title="Pleros Podcast" meta={`${plural(history.podcast.episodes, "episode")} listened${history.podcast.firstOn && history.podcast.lastOn ? ` · ${short(history.podcast.firstOn)} to ${short(history.podcast.lastOn)}` : ""}`} /></ul></div>
        </> : null}
        {history.videos.watched ? <>
          <div className={group.sectionTitle}><h2>Video series</h2><span className={group.rowMeta}>{plural(history.videos.watched, "video")}</span></div>
          <div className={group.panel}><ul className={group.list}><Row href="/dashboard/library/videos"
            chip={<Chip bg="#fbeab4" fg="#5a4308"><PlayIcon /></Chip>}
            title="Video series" meta={`${plural(history.videos.watched, "video")} watched${history.videos.firstOn && history.videos.lastOn ? ` · ${short(history.videos.firstOn)} to ${short(history.videos.lastOn)}` : ""}`} /></ul></div>
        </> : null}
      </>}
  </section>;
}

/** One level: every teaching in order, when you heard it and your quiz, each opening to listen again (the title gets the room, so no label). */
export function LearningLevelView({ level }: { level: PastLevel }) {
  return <section className={monthStyles.page}>
    <header>
      <h1>Level {level.level} · {level.title}</h1>
      <p className={group.sub}>{levelMeta(level)}</p>
    </header>
    <div className={group.panel}><ul className={group.list}>{level.tracks.map(track => {
      const meta = [track.listened ? (track.listenedOn ? `Listened ${short(track.listenedOn)}` : "Listened") : "Not listened yet", track.quiz !== null ? `quiz ${track.quiz}%` : null].filter(Boolean).join(" · ");
      const body = <>
        <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-medium ${track.listened ? "bg-(--color-community-green-ink,#2c6a22) text-white" : "border border-(--dashboard-panel-edge,#e2e5ea) text-(--color-text-muted)"}`} aria-hidden="true">{track.position}</span>
        <span className={group.rowCopy}><span className={group.rowTitle}>{track.title}</span><span className={group.rowMeta}>{meta}</span></span>
        {track.open ? <ChevronRightIcon className={`${group.chev} size-4`} strokeWidth={2} aria-hidden="true" /> : null}
      </>;
      return <li key={track.dayNumber}>{track.open ? <Link href={`/dashboard/sogp/course/day/${track.dayNumber}`} aria-label={`${track.title}, ${track.listened ? "listen again" : "listen"}`} className={group.row}>{body}</Link> : <div className={group.row}>{body}</div>}</li>;
    })}</ul></div>
  </section>;
}
