import type { ReportCardPrompt } from "@/lib/community/report-card";
import { dailyCategoryStatus, type DailyReportCategory, type DailyReportDeclaration } from "@/lib/community/daily-report";
import type { StatusTone } from "@/components/dashboard/v3/primitives";
import type { previewMonthlyLeaderboard } from "@/lib/leaderboard/monthly";
import type { CalendarDay } from "@/lib/learning/month-calendar";
import type { DayDevotion } from "./day-devotion";
export type HomeReport = { category: DailyReportCategory; title: string; description: string; status: string; tone: StatusTone };
export function homeReportRows(input: { devotionalCount: number; ministryCount: number; meetingCount: number; declarations: { category: string; declaration: string }[] }): HomeReport[] {
  return (["devotional", "ministry", "meetings"] as const).map(category => {
    const declaration = input.declarations.find(row => row.category === category)?.declaration as DailyReportDeclaration | undefined;
    const count = category === "devotional" ? input.devotionalCount : category === "ministry" ? input.ministryCount : input.meetingCount;
    const storedStatus = dailyCategoryStatus({ category, declaration: declaration ?? null, activityCount: count, hasDevotionalActivity: input.devotionalCount > 0 });
    const confirmed = category === "devotional" && declaration === "confirmed";
    const status = confirmed ? "Confirmed" : storedStatus === "reported" ? "Reported" : storedStatus === "nil" ? "Nil declared" : category === "devotional" && count > 0 ? "Not confirmed" : "Not reported";
    return {
      category, title: category === "devotional" ? "Devotion" : category === "ministry" ? "Ministry" : "Meetings",
      description: count > 0 ? `${count} ${category === "meetings" ? `meeting${count === 1 ? "" : "s"} recorded` : `activit${count === 1 ? "y" : "ies"} logged`}` : status === "Nil declared" ? "No activity declared" : "No activity logged",
      status, tone: confirmed || storedStatus === "reported" ? "green" : status === "Not confirmed" ? "amber" : status === "Nil declared" ? "lilac" : "neutral",
    };
  });
}

/** Paper adaptive home cards: start (blue), traditional, podcast (white, per-episode). */
export type HomeLearningCard =
  /** No path yet, or a plan path saved before its plan; the copy defaults to choosing a path. */
  | { kind: "start"; href: string; meta?: string; title?: string; summary?: string; action?: string }
  | { kind: "traditional"; title: string; href: string; completed: number; total: number; level?: number; ended?: boolean }
  | { kind: "podcast"; pace: 1 | 2; href: string; doctrinal?: boolean; series: string; episodes: { part: string; duration: string; durationSeconds: number; positionSeconds: number; listened: boolean }[]; dayNumber: number; ended?: boolean }
  // The same states as Learning's card (user, 27 November).
  // Finished every level, or a podcast or personalised plan: what's next is another path (user, 2 December 2026).
  | { kind: "finished"; tracks: number; certificate: boolean; plan?: { listened: number; unit: "episode" | "teaching" | "video" } }
  | { kind: "withdrawn"; title: string };

export type HomeToday = {
  dateKey: string;
  dateLabel: string;
  /** Today's teaching: the traditional track (ticked when listened) or the podcast day (ticked by the player). */
  teaching: { title: string; href: string; done: boolean; dayNumber: number | null; podcast: boolean; questionGuid: string | null; level?: number; heard?: TeachingHeard; items?: HomeListen[]; note?: string; waiting?: boolean; optional?: boolean; /** Videos: watched, not listened to. */ watch?: boolean } | null;
  /** The 5:30 am Prayer Watch, every day of the month (Pastor, 25 November 2026). */
  prayerWatch: { complete: boolean };
  /** The traditional path's quiz and written response, marked done when finished; null on the podcast path. */
  assessment: { complete: boolean; href: string } | null;
  /** Kept for Learning and the SOGP page; Home's Today no longer shows it. */
  review: { title: string; when: string; href: string | null; complete: boolean } | null;
  done: number;
  total: number;
};
/** The shared month on Home's Today: what you did each day, and your plan to the month's end. */
export type HomeMonth = { key: string; name: string; todayKey: string; daysLeft: number; daysSoFar: number; podcast: boolean; days: Record<string, CalendarDay>; reportDays?: string[] | null; devotion?: Record<string, DayDevotion> };
export type HomeSogp = {
  cohortTitle: string;
  weekLabel: string | null;
  today: HomeToday | null;
  month: HomeMonth | null;
  /** The learner's invite link and code for Home's Invite someone panel (Pastor, 20 October). */
  invite?: { code: string; url: string; joined: number } | null;
  group: { kind: "member"; groupName: string; leaderFirstName: string } | { kind: "leader"; groups: number; disciples: number } | { kind: "none" };
};

/**
 * This month's leaderboard for Home (Pastor, 25 November 2026): the top five
 * and you, for everyone signed in. `me` is null while you have no points or
 * have hidden yourself; `points` is yours either way.
 */
export type HomeLeaderboard = ReturnType<typeof previewMonthlyLeaderboard>;

export type DashboardHomeData = {
  day: string;
  card?: HomeLearningCard;
  learning: { title: string; href: string; action: string; completed: number; total: number; enrolled: boolean; unit?: "tracks" | "episodes" | "videos"; pathLabel?: string };
  sogp?: HomeSogp | null;
  leaderboard?: HomeLeaderboard | null;
  /** Last week's report card, until it's been opened (Pastor, 29 December 2026). */
  reportCard?: ReportCardPrompt | null;
  /** Today's tasks beyond SOGP (Pastor, 6 December 2026): report parts and the natural assignment, for people who report. */
  tasks?: { reports: HomeReport[] | null; ministry?: { evangelism: number; discipleship: number } | null; online?: string[] | null;
    /** Today's No answers, by part, with their reasons. */
    reasons?: Partial<Record<"evangelism" | "discipleship" | "meetings" | "online", string>>; assignment: { goals: number } | null; minutesNow: number };
};

type JourneyDay = {
  dateKey: string;
  kind: "weekday" | "weekend" | "review";
  state: "complete" | "missed" | "current" | "future";
  prayerWatchComplete: boolean;
  track: null | { lessonId: number; dayNumber: number; title: string; assessmentComplete: boolean; quizPassed: boolean; audioListened: boolean; audioListenedAt?: string | null; curriculumLevel?: number; accessible: boolean };
  review: null | { title: string; startsAt: string; liveUrl: string | null; recordingUrl: string | null; complete: boolean };
};
/**
 * How Home ticks today's teaching as heard without the player (user, 11 December 2026): a Doctrinal
 * day through its progress route, or a plan day's episodes through the plan, at its revision.
 */
export type TeachingMark = { kind: "day"; dayNumber: number } | { kind: "plan"; guids: string[]; revision: number };
export type TeachingHeard = { listened: boolean; mark: TeachingMark };
/** One thing to hear today when following new episodes: the new one, or the plan's day. */
export type HomeListen = { title: string; line: string; href: string; listened: boolean; mark: Extract<TeachingMark, { kind: "plan" }> };
/**
 * On the podcast path, today's listening. Someone following new episodes (user, 27 December 2026) can
 * have several things to hear (`items`) and a line on the new one (`note`), `waiting` while it's still to come; `optional` when nothing's out.
 */
export type HomePodcastTeaching = { title: string; href: string; done: boolean; plan?: { guids: string[]; revision: number }; items?: HomeListen[]; note?: string; waiting?: boolean; optional?: boolean; watch?: boolean } | null;

const REVIEW_DAY_FORMAT = new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "Africa/Lagos" });
const SHORT_WEEKDAY_FORMAT = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });
const SHORT_MONTH_FORMAT = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const DAY_NUMBER_FORMAT = new Intl.DateTimeFormat("en-GB", { day: "numeric", timeZone: "UTC" });
const LAGOS_KEY_FORMAT = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" });

/** Marked listened on this Lagos day. */
const heardOn = (track: { audioListened: boolean; audioListenedAt?: string | null }, dayKey: string) =>
  track.audioListened && Boolean(track.audioListenedAt) && LAGOS_KEY_FORMAT.format(new Date(track.audioListenedAt!)) === dayKey;

/**
 * Today's Doctrinal teaching, the one You Home and My reports both show (14 December 2026: My reports
 * dropped Assessment after the cohort). During the cohort it's today's track; after it, the first teaching,
 * in order, not yet both heard and answered. One heard today stays today's teaching until tomorrow, answered
 * or not, so marking it listened never swaps in the next (user, 26 December 2026).
 */
export function todaysSogpTrack(days: JourneyDay[], todayKey: string) {
  const today = days.find(day => day.dateKey === todayKey);
  const lastKey = days.map(day => day.dateKey).sort().at(-1);
  if (!today && lastKey !== undefined && todayKey > lastKey) {
    const open = days.flatMap(day => day.track?.accessible ? [day.track] : []);
    const heardToday = open.filter(item => heardOn(item, todayKey)).sort((a, b) => a.audioListenedAt!.localeCompare(b.audioListenedAt!));
    return heardToday[0] ?? open.find(item => !item.audioListened || !item.assessmentComplete) ?? null;
  }
  return today?.track?.accessible ? today.track : null;
}

/**
 * Today on Home: three things to tick, Teaching (listened), Prayer Watch, and
 * Assessment on the traditional path (done once the quiz and written response
 * are). The calendar above them is the shared month (Pastor, 25 November 2026),
 * so Today shows every day, before and after the cohort's own dates. After the
 * cohort, Teaching and Assessment are the first track still to catch up.
 * `podcast` is today's listening on the podcast path, which has no assessment;
 * undefined means traditional. `morningPrayed` ticks Prayer Watch on days
 * outside the cohort.
 */
export function homeSogpToday(days: JourneyDay[], todayKey: string, podcast?: HomePodcastTeaching, morningPrayed = false): HomeToday {
  const today = days.find(day => day.dateKey === todayKey);
  const lastKey = days.map(day => day.dateKey).sort().at(-1);
  const after = !today && lastKey !== undefined && todayKey > lastKey;
  const nextReview = days.find(day => day.dateKey >= todayKey && day.review && !day.review.complete)?.review ?? null;
  const reviewDay = today?.review ?? nextReview;
  const review = reviewDay ? {
    title: reviewDay.title,
    when: today?.review ? "Today" : REVIEW_DAY_FORMAT.format(new Date(reviewDay.startsAt)),
    href: today?.review ? reviewDay.recordingUrl ?? reviewDay.liveUrl : null,
    complete: reviewDay.complete,
  } : null;
  // After the cohort, catching up: one heard today is done and stays here, its assessment ticked apart
  // (user, 26 December 2026); otherwise the first, in order, not yet both heard and answered. One heard on
  // an earlier day never shows as today's done task (user, 9 December 2026).
  const track = podcast === undefined ? todaysSogpTrack(days, todayKey) : null;
  const heard = track ? track.audioListened && (!after || heardOn(track, todayKey)) : false;
  const teaching: HomeToday["teaching"] = podcast ? { title: podcast.title, href: podcast.href, done: podcast.done, dayNumber: null, podcast: true, questionGuid: null,
      ...(podcast.plan?.guids.length ? { heard: { listened: podcast.done, mark: { kind: "plan" as const, ...podcast.plan } } } : {}),
      ...(podcast.items ? { items: podcast.items } : {}), ...(podcast.note ? { note: podcast.note } : {}), ...(podcast.waiting ? { waiting: true } : {}), ...(podcast.optional ? { optional: true } : {}), ...(podcast.watch ? { watch: true } : {}) }
    : track ? { title: track.title, href: `/dashboard/sogp/course/day/${track.dayNumber}`, done: heard, dayNumber: track.dayNumber, podcast: false, questionGuid: `sogp-lesson-${track.lessonId}`, level: track.curriculumLevel,
      heard: { listened: track.audioListened, mark: { kind: "day" as const, dayNumber: track.dayNumber } } }
    : null;
  const assessment = track ? { complete: track.assessmentComplete, href: `/dashboard/sogp/course/day/${track.dayNumber}` } : null;
  const prayerWatch = { complete: today ? today.prayerWatchComplete || morningPrayed : morningPrayed };
  const checks = [...(teaching && !teaching.optional ? [teaching.done] : []), prayerWatch.complete, ...(assessment ? [assessment.complete] : [])];
  return {
    dateKey: todayKey,
    // Short, so it sits beside the days left (user, 2 December 2026): "Wed Dec 2".
    dateLabel: (() => { const at = new Date(`${todayKey}T00:00:00.000Z`); return `${SHORT_WEEKDAY_FORMAT.format(at)} ${SHORT_MONTH_FORMAT.format(at)} ${DAY_NUMBER_FORMAT.format(at)}`; })(),
    teaching,
    prayerWatch,
    assessment,
    review,
    done: checks.filter(Boolean).length,
    total: checks.length,
  };
}

/** "Week 2 of 4" while the cohort runs; null before and after. */
export function cohortWeekLabel(startsAt: string, endsAt: string, todayKey: string) {
  const lagosKey = (iso: string) => LAGOS_KEY_FORMAT.format(new Date(iso));
  const start = lagosKey(startsAt), end = lagosKey(endsAt);
  if (todayKey < start || todayKey > end) return null;
  const dayIndex = (key: string) => Math.round(new Date(`${key}T00:00:00.000Z`).getTime() / 86_400_000);
  const total = Math.max(1, Math.ceil((dayIndex(end) - dayIndex(start) + 1) / 7));
  return `Week ${Math.min(total, Math.floor((dayIndex(todayKey) - dayIndex(start)) / 7) + 1)} of ${total}`;
}
