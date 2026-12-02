"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { CheckIcon, CopyIcon, Share2Icon, TrophyIcon, UserPlusIcon, UsersRoundIcon } from "lucide-react";
import type { DashboardHomeData, HomeLeaderboard, HomeLearningCard, HomeMonth, HomeSogp, HomeToday } from "@/lib/dashboard/home";
import { buildReferralShareMessage } from "@/lib/sogp/referral";
import { LeaderboardPreview } from "@/components/sogp/learning/leaderboard-preview";
import { ReportSheet, sheetStyles } from "@/components/community/report/report-sheet";
import { DashboardIcon } from "./primitives";
import styles from "./dashboard.module.css";
import { MonthCalendar } from "@/components/dashboard/month/month-calendar";
import { daysLeftLabel } from "@/lib/learning/month-calendar";

// Only loaded when a learner opens it.

type LearningDoor = {
  href: string;
  meta: string;
  title: string;
  summary: string;
  action: string;
  value: number;
  total: number;
};

function learningDoor(card: HomeLearningCard | undefined, fallback: DashboardHomeData["learning"]): LearningDoor {
  if (card?.kind === "start") {
    return {
      href: card.href,
      meta: card.meta ?? "SOGP",
      title: card.title ?? "Start your SOGP journey",
      summary: card.summary ?? "Pick a path you can keep up with",
      action: card.action ?? "Choose your SOGP path",
      value: 0,
      total: 0,
    };
  }

  if (card?.kind === "finished") {
    return {
      href: "/dashboard/sogp/path",
      meta: card.plan ? "Plan complete" : "SOGP · Completed",
      title: card.plan ? "You’ve finished your plan" : "You’ve finished every level",
      summary: card.plan ? `${card.plan.listened} ${card.plan.unit}${card.plan.listened === 1 ? "" : "s"} listened` : `${card.tracks} tracks${card.certificate ? " · certificate ready" : " complete"}`,
      action: "Choose what’s next",
      value: 0,
      total: 0,
    };
  }

  if (card?.kind === "withdrawn") {
    return {
      href: "/dashboard/sogp",
      meta: "SOGP",
      title: card.title,
      summary: "Your enrolment is withdrawn. Your history stays on Learning",
      action: "Open learning",
      value: 0,
      total: 0,
    };
  }

  if (card?.kind === "traditional") {
    return {
      href: card.href,
      // The same words as Learning's card (user, 28 November): level and pace, never a second name for the path.
      meta: [card.level ? `Level ${card.level}` : null, "1 hr a day"].filter(Boolean).join(" · "),
      title: card.title,
      summary: card.levelDone ? "Choose your next level, or what’s next" : `${card.completed} of ${card.total} tracks done${card.ended ? " · cohort ended" : ""}`,
      action: card.levelDone ? "Choose your next level" : "Resume learning",
      value: card.completed,
      total: card.total,
    };
  }

  if (card?.kind === "podcast") {
    const listened = card.episodes.filter(episode => episode.listened).length;
    const active = card.episodes.find(episode => !episode.listened);
    // What's on today, short: the bar under it shows how much is listened (user, 27 November).
    const numbers = card.episodes.map(episode => /^Part (\d+)$/.exec(episode.part)?.[1]);
    const today = numbers.every(Boolean)
      ? `${numbers.length === 1 ? "Part" : "Parts"} ${numbers.join(" and ")} today`
      : `${card.episodes.length} ${card.episodes.length === 1 ? "episode" : "episodes"} today`;
    return {
      href: card.href,
      meta: card.doctrinal ? "One a day · Personalised path" : `${card.pace === 2 ? "30" : "15"} min a day · Podcast path`,
      title: card.series,
      summary: card.ended ? "Your cohort has ended. Your plan stays open" : card.doctrinal ? "Today’s teaching" : today,
      action: active?.positionSeconds ? "Resume learning" : "Start learning",
      value: listened,
      total: card.episodes.length,
    };
  }

  return {
    href: fallback.href,
    meta: fallback.pathLabel ?? "SOGP",
    title: fallback.title,
    summary: fallback.total > 0
      ? `${fallback.completed} of ${fallback.total} ${fallback.unit ?? "tracks"} completed`
      : "Your learning and progress stay with you.",
    action: fallback.action,
    value: fallback.completed,
    total: fallback.total,
  };
}

/**
 * Home's one title (Pastor, 2 December 2026): the welcome on its own line,
 * then where to start. No greeting or cohort line under it.
 */
export function homeHeading(card: DashboardHomeData["card"], name?: string): { welcome: string; line: string | null } {
  const welcome = name ? `Welcome, ${name}` : "Welcome";
  if (card?.kind === "start") return { welcome, line: "Let’s get you started" };
  if (card?.kind === "finished") return { welcome, line: "Here’s what’s next" };
  if (card?.kind === "withdrawn") return { welcome, line: null };
  if (card?.kind === "traditional" && card.levelDone) return { welcome, line: "Choose your next level" };
  // As on Learning: once you've begun, continue (user, 2 December 2026).
  const started = card?.kind === "traditional" ? card.completed > 0 : card?.kind === "podcast" ? card.episodes.some(episode => episode.listened || episode.positionSeconds > 0) : false;
  const what = card?.kind === "podcast" ? "listening" : "teaching";
  return { welcome, line: started ? `Continue with today’s ${what}` : `Start today’s ${what}` };
}

/** One illustrated card per SOGP level; level 1, podcast paths and unknown levels use the staircase. */
const learningArt: Record<number, { image: string; field: string; accent: string; ink: string }> = {
  1: { image: "my-learning-background-v5.webp", field: "#2056d6", accent: "#d8ff65", ink: "#2056d6" },
  2: { image: "my-learning-level-2.webp", field: "#24704d", accent: "#ffd479", ink: "#1d5e40" },
  3: { image: "my-learning-level-3.webp", field: "#b84f35", accent: "#ffe0a3", ink: "#a8432c" },
  4: { image: "my-learning-level-4.webp", field: "#56298a", accent: "#ffd479", ink: "#4a2275" },
};

function LearningDestination({ card, fallback }: {
  card: HomeLearningCard | undefined;
  fallback: DashboardHomeData["learning"];
}) {
  const door = learningDoor(card, fallback);
  const percent = door.total > 0 ? Math.min(100, door.value / door.total * 100) : 0;
  // As on Learning: the finished card takes level 2's art, everything else level 1 unless it's a level's track.
  const art = learningArt[card?.kind === "traditional" ? card.level ?? 1 : card?.kind === "finished" ? 2 : 1] ?? learningArt[1];

  return <section
    className={styles.homeLearningCard}
    aria-label="My learning"
    data-learning-art={art.image}
    style={{
      // Phones use the 3:2 art; wide desktop cards switch to the 3:1 cut (CSS).
      ["--learning-art" as string]: `url("/assets/dashboard/learning-card/${art.image}")`,
      ["--learning-art-wide" as string]: `url("/assets/dashboard/learning-card/${art.image.replace(".webp", "-wide.webp")}")`,
      backgroundColor: art.field,
      ["--learning-accent" as string]: art.accent,
      ["--learning-ink" as string]: art.ink,
    }}
  >
    {/* The title above already says what this is (Pastor, 2 December 2026): the card opens on its level and pace. */}
    <div className={styles.homeLearningTopline}>
      <span className={styles.homeLearningPace}>{door.meta}</span>
    </div>
    <h2 className={styles.homeLearningTitle} title={door.title} data-dashboard-learning-title>{door.title}</h2>
    <p className={styles.homeLearningSummary}>{door.summary}</p>
    {door.total > 0 ? <div className={styles.homeLearningProgressRow}>
      <div
        className={styles.homeLearningProgress}
        role="progressbar"
        aria-label="Learning progress"
        aria-valuemin={0}
        aria-valuemax={door.total}
        aria-valuenow={door.value}
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <span>{Math.round(percent)}%</span>
    </div> : null}
    <Link className={styles.homeLearningAction} href={door.href} data-tour="home-learning">
      {door.action}
      <DashboardIcon name="arrow" size={16} strokeWidth={2} />
    </Link>
  </section>;
}

/**
 * Today: the shared month (Pastor, 25 November 2026), folded to this week with
 * the rest a tap away. Tapping a day shows its tasks; the blue card above is
 * today's teaching, and Prayer Watch has its own section (Pastor, 2 December 2026).
 */
function TodaySection({ today, month }: { today: HomeToday; month: HomeMonth | null }) {
  return <section className={styles.homeSection} aria-labelledby="home-today-heading" data-tour="home-today">
    <div className={styles.homeSectionHeader}>
      <h2 id="home-today-heading">How’s your day in purpose going?</h2>
    </div>
    <div className={styles.homePanel}>
      <div className={styles.homeTodayHead}>
        <span className={styles.rowTitle}>{today.dateLabel}</span>
        {month ? <span className={styles.metadata}>{month.daysSoFar === 1 ? "A new month" : daysLeftLabel(month.daysLeft, "Last day")}</span> : null}
      </div>
      {month ? <MonthCalendar monthKey={month.key} todayKey={month.todayKey} days={month.days} podcast={month.podcast} reportDays={month.reportDays} collapsible selectToday pendingToday reportInSheet devotion={month.devotion} /> : null}
    </div>
  </section>;
}

function ActionRow({ href, icon, tone, title, children, action, prefetch, onClick }: { href?: string; icon: ReactNode; tone: [string, string]; title: ReactNode; children?: ReactNode; action: string; prefetch?: false; onClick?: () => void }) {
  return <li className={styles.homeActionRow}>
    <span className={styles.homeActionIcon} style={{ background: tone[0], color: tone[1] }} aria-hidden="true">{icon}</span>
    <span className={styles.homeActionCopy}><b>{title}</b>{children}</span>
    {onClick
      ? <button type="button" className={styles.homeActionButton} onClick={onClick}>{action}</button>
      : <Link href={href!} prefetch={prefetch} className={styles.homeActionButton}>{action}</Link>}
  </li>;
}

/** Grow together as actionable rows with buttons (Pastor review, 18 October), not illustrated tiles. */
function GrowTogether({ sogp, leaderboard }: { sogp: HomeSogp; leaderboard: HomeLeaderboard | null | undefined }) {
  const group = sogp.group;
  return <section className={styles.homeSection} aria-labelledby="home-grow-heading">
    <div className={styles.homeSectionHeader}><h2 id="home-grow-heading">Check in with your community</h2></div>
    <ul className={styles.homeActions}>
      {/* With a board to show, the leaderboard has its own preview at the end of Home. */}
      {leaderboard?.top.length ? null : <ActionRow href="/dashboard/leaderboard" icon={<TrophyIcon className="size-4" strokeWidth={2} />} tone={["#fff1c2", "#8a5a00"]} title={leaderboard?.me ? <>Leaderboard · <span className={styles.homeRank}>#{leaderboard.me.rank}</span></> : "Leaderboard"} action="View">
        <span>{leaderboard?.points ? `${leaderboard.points} points in ${leaderboard.month}` : "See who’s growing this month"}</span>
      </ActionRow>}
      {/* With a link to show, Invite someone has its own panel. */}
      {sogp.invite ? null : <ActionRow href="/dashboard/sogp/referrals" icon={<UserPlusIcon className="size-4" strokeWidth={2} />} tone={["#f6d9de", "#5e2236"]} title="Invite someone" action="Share link">
        <span>Share your link and walk with them</span>
      </ActionRow>}
      {group.kind === "member"
        ? <ActionRow href="/dashboard/community/discipleship" prefetch={false} icon={<UsersRoundIcon className="size-4" strokeWidth={2} />} tone={["#efe7fb", "#56209c"]} title="My group" action="Open"><span>{group.leaderFirstName}&apos;s group</span></ActionRow>
        : group.kind === "leader"
          ? <ActionRow href={group.groups > 1 ? "/dashboard/community/groups" : "/dashboard/community/discipleship"} prefetch={false} icon={<UsersRoundIcon className="size-4" strokeWidth={2} />} tone={["#efe7fb", "#56209c"]} title={group.groups > 1 ? "Your groups" : "Your group"} action="Open"><span>{group.disciples} {group.disciples === 1 ? "disciple" : "disciples"}{group.groups > 1 ? ` in ${group.groups} groups` : ""}</span></ActionRow>
          : <ActionRow href="/dashboard/sogp/discipleship" prefetch={false} icon={<UsersRoundIcon className="size-4" strokeWidth={2} />} tone={["#efe7fb", "#56209c"]} title="Start your group" action="Invite"><span>Walk through SOGP with people you invite</span></ActionRow>}
    </ul>
  </section>;
}

/** Invite someone as its own panel (Pastor, 20 October): the link and code to copy, and Share. Sharing never assigns or invites by itself. */
function InvitePanel({ invite }: { invite: NonNullable<HomeSogp["invite"]> }) {
  const [copied, setCopied] = useState<"link" | "code" | null>(null);
  const [open, setOpen] = useState(false);
  const copy = async (kind: "link" | "code") => {
    try { await navigator.clipboard.writeText(kind === "link" ? invite.url : invite.code); setCopied(kind); window.setTimeout(() => setCopied(null), 2000); } catch { setCopied(null); }
  };
  const share = async () => {
    const text = `${buildReferralShareMessage()} ${invite.url}`;
    try { if (navigator.share) { await navigator.share({ title: "Join me in SOGP", text, url: invite.url }); return; } } catch { return; }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };
  const copyButton = (kind: "link" | "code") => <button type="button" className={styles.homeInviteCopy} onClick={() => copy(kind)} aria-label={kind === "link" ? "Copy your link" : "Copy your code"}>
    {copied === kind ? <><CheckIcon className="size-3.5" strokeWidth={2.4} aria-hidden="true" />Copied</> : <><CopyIcon className="size-3.5" strokeWidth={2.2} aria-hidden="true" />Copy</>}
  </button>;
  return <section className={styles.homeSection} aria-labelledby="home-invite-heading">
    <div className={styles.homeSectionHeader}>
      <h2 id="home-invite-heading">Invite someone to Pleros</h2>
      <Link href="/dashboard/sogp/referrals" className={styles.textAction}>{invite.joined ? `${invite.joined} joined` : "Who joined"}</Link>
    </div>
    {/* One row; the link, code and Share open in a drawer (user, 2 December 2026). */}
    <ul className={styles.homeActions}>
      <ActionRow icon={<UserPlusIcon className="size-4" strokeWidth={2} />} tone={["#f6d9de", "#5e2236"]} title="Share your link" action="Share" onClick={() => setOpen(true)}>
        <span>Walk with them through SOGP</span>
      </ActionRow>
    </ul>
    {open ? <ReportSheet title="Invite someone to Pleros" subtitle="Share your link and walk with them through SOGP" onClose={() => setOpen(false)}
      footer={() => <button type="button" className={sheetStyles.primary} style={{ gap: 7 }} onClick={share}><Share2Icon className="size-4" strokeWidth={2.2} aria-hidden="true" />Share your link</button>}>
      {() => <div className={styles.homeInvite}>
        <div className={styles.homeInviteField}>
          <span className={styles.homeInviteValue}><b>{invite.url.replace(/^https?:\/\//, "")}</b><span>Your link</span></span>
          {copyButton("link")}
        </div>
        <div className={styles.homeInviteField}>
          <span className={styles.homeInviteValue}><b>{invite.code}</b><span>Your code</span></span>
          {copyButton("code")}
        </div>
      </div>}
    </ReportSheet> : null}
  </section>;
}

export function DashboardHomeView({ name, data }: { name?: string; data: DashboardHomeData }) {
  const sogp = data.sogp;
  const heading = homeHeading(data.card, name);

  return <div className={`${styles.content} ${styles.homeContent}`}>
    <div className={styles.homeGreeting}>
      {/* One welcoming line that says where to start (Pastor, 2 December 2026); no greeting or cohort line under it. */}
      <h1 className={styles.greeting} data-dashboard-greeting>{heading.welcome}{heading.line ? <span className="block [text-wrap:balance]">{heading.line}</span> : null}</h1>
    </div>
    <div className={styles.homeMain}>
      <LearningDestination card={data.card} fallback={data.learning} />
      {sogp?.today ? <TodaySection today={sogp.today} month={sogp.month} /> : null}
    </div>
    <div className={styles.homeSide}>
      {/* Your community before inviting someone new (user, 2 December 2026). */}
      {sogp ? <GrowTogether sogp={sogp} leaderboard={data.leaderboard} /> : null}
      {sogp?.invite ? <InvitePanel invite={sogp.invite} /> : null}
      {/* The month's board, for everyone signed in, last on the page (Pastor, 2 December 2026). */}
      {data.leaderboard?.top.length ? <div className={styles.homeSection}><LeaderboardPreview board={data.leaderboard} id="home-leaderboard" dense month={data.leaderboard.month} /></div> : null}
    </div>
  </div>;
}
