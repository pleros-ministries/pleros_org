import { getOnlineMinistry } from "@/lib/db/queries/online-ministry";
import { getOwnNoReasons } from "@/lib/db/queries/report-answers";
import "server-only";
import { getReportCardPrompt } from "@/lib/db/queries/report-card";
import type { getDashboardViewer } from "./viewer";
import { getSogpDashboardData } from "@/lib/db/queries/sogp";
import { getOwnSogpLearning } from "@/lib/db/queries/sogp-learning";
import { listEpisodesHeardOn } from "@/lib/db/queries/month-activity";
import { learningResume, planDayHeardToday } from "@/lib/sogp/learning-view";
import { followedTeaching } from "./followed-teaching";
import { followingSince, newEpisodeHref, newEpisodeToday } from "@/lib/sogp/podcast-follow";
import { partOf, seriesOf } from "@/lib/sogp/podcast-series";
import { getLearningCatalogue } from "@/lib/db/queries/learning-catalogue";
import { isPlanPath, isPodcastPath } from "@/lib/sogp/learning-input";
import { chosenSeries, videoChoiceLine } from "@/lib/sogp/video-series";
import { videoTeaching } from "./video-teaching";
import { lagosToday } from "@/lib/sogp/daily-date";
import { reportableDateKeys } from "@/lib/community/ministry-report";
import { readDayDevotion } from "./day-devotion";
import { getHomeDiscipleshipSummary } from "@/lib/db/queries/sogp-discipleship";
import { getActiveSogpJourney } from "@/lib/db/queries/sogp-journey";
import { getHomeInvite } from "@/lib/db/queries/sogp-referrals";
import { getMonthlyLeaderboard } from "@/lib/db/queries/monthly-leaderboard";
import { previewMonthlyLeaderboard } from "@/lib/leaderboard/monthly";
import { cohortWeekLabel, homeSogpToday, type DashboardHomeData, type HomePodcastTeaching, type HomeSogp } from "./home";
import { getMonthCalendarData } from "./month-data";
import { doctrinalOrder, doctrinalPicks } from "@/lib/sogp/doctrinal-order";
import { getTodayReports } from "./today-reports";
import { getNaturalAssignmentSummary } from "@/lib/db/queries/natural-assignment";
import { lagosMinutes } from "./home-tasks";

/** Authenticated, read-only projection. No fixture identity or invented playback position. */
export async function getDashboardHomeData(viewer: NonNullable<Awaited<ReturnType<typeof getDashboardViewer>>>): Promise<DashboardHomeData> {
  const userId = viewer.session.user.id;
  const day = lagosToday();
  const enrolled = viewer.capabilities.sogpEnrolled;
  // Reads that need nothing from the rest start at once (speed, 2 December 2026): today's
  // Prayer Watch and Bible data, and the podcast catalogue the card and month both use.
  const devotionRead = enrolled ? readDayDevotion(userId, day, { plan: Boolean(viewer.capabilities.reporting) }).catch(() => null) : Promise.resolve(null);
  const catalogueRead = enrolled ? getLearningCatalogue().catch(() => []) : Promise.resolve([]);
  // Today's tasks (Pastor, 6 December 2026): ministry, meetings and the natural assignment, for people who report.
  const reportsRead = viewer.capabilities.reporting ? getTodayReports(userId) : Promise.resolve(null);
  const assignmentRead = viewer.capabilities.reporting ? getNaturalAssignmentSummary(userId, day).catch(() => undefined) : Promise.resolve(undefined);
  // Online ministry (Pastor, 11 December 2026); null hides the task if it can't be read.
  const onlineRead = viewer.capabilities.reporting ? getOnlineMinistry(userId, day).catch(() => null) : Promise.resolve(null);
  // Today's No answers, so each ministry part shows its Yes or No as My reports does (user, 16 December 2026).
  const reasonsRead = viewer.capabilities.reporting ? getOwnNoReasons(userId, day).catch(() => null) : Promise.resolve(null);
  const cardRead = viewer.capabilities.reporting ? getReportCardPrompt(userId).catch(() => null) : Promise.resolve(null);
  const [course, state, journey, leaderboard, group, invite, heardToday] = await Promise.all([
    viewer.capabilities.sogpEnrolled ? getSogpDashboardData(userId) : Promise.resolve(null),
    viewer.capabilities.sogpEnrolled ? getOwnSogpLearning(userId) : Promise.resolve(null),
    // SOGP is the home's centre. Each read degrades to "not shown" on its own.
    enrolled ? getActiveSogpJourney(userId).catch(() => null) : Promise.resolve(null),
    // One board for everyone signed in (Pastor, 25 November 2026).
    getMonthlyLeaderboard(userId).catch(() => null),
    enrolled ? getHomeDiscipleshipSummary(userId).catch(() => ({ kind: "none" as const })) : Promise.resolve({ kind: "none" as const }),
    enrolled ? getHomeInvite(userId).catch(() => null) : Promise.resolve(null),
    enrolled ? listEpisodesHeardOn(userId, day).catch(() => []) : Promise.resolve([]),
  ]);
  // The Doctrinal path in the order it's taken: the learner's own picks, or Level 1, 2 then 3
  // (PPC levels, 3 December 2026).
  const ordered = course ? doctrinalOrder(course.tracks.filter(track => track.lesson.status === "published"), state) : [];
  const next = ordered.find(track => track.accessible && !track.completed);
  const last = ordered.filter(track => track.accessible).at(-1);
  const lesson = next ?? last;
  const waiting = learningResume(state);
  const podcast = isPodcastPath(state?.path) && state?.plan;
  // The Video series path (user, 27 December 2026): today's videos, from the plan.
  const video = state?.path === "video" && state.plan ? videoTeaching(state, new Set(heardToday)) : undefined;
  // Following new episodes, alone or with a plan of past ones (user, 27 December 2026).
  const since = followingSince(state);
  const heardSet = new Set(state?.progress.listenedEpisodeGuids ?? []);
  const newToday = since ? newEpisodeToday({ episodes: await catalogueRead, since, listened: heardSet, heardToday: new Set(heardToday), todayKey: day, minutesNow: lagosMinutes() }) : null;
  // A podcast path saved before anything was chosen (user, 24 November).
  const planless = Boolean(state?.revision && isPodcastPath(state.path) && !state.plan && !since);
  const planned = podcast || video !== undefined ? new Set([...state!.plan!.episodeGuids,...state!.plan!.historyEpisodeGuids]) : null;
  const podcastCard = async (planDay: { dayNumber: number; episodeGuids: string[] }): Promise<Extract<DashboardHomeData["card"], { kind: "podcast" }>> => {
    const catalogue = new Map((await catalogueRead).map(row => [row.guid, row]));
    const positions = new Map(state!.progress.playbackPositions.map(row => [row.episodeGuid, row.positionSeconds]));
    const listenedSet = new Set(state!.progress.listenedEpisodeGuids);
    const parsed = planDay.episodeGuids.map(guid => {
      const item = catalogue.get(guid), title = item?.title ?? "Episode";
      const match = /^(.*?)\s*\((Part\s+\d+)\)\s*$/i.exec(title);
      const durationSeconds = (item?.duration ?? "").split(":").map(Number).reduce((total, value) => Number.isNaN(value) ? total : total * 60 + value, 0);
      return { series: match?.[1] ?? title, part: match?.[2] ?? title, duration: item?.duration ?? "", durationSeconds, positionSeconds: positions.get(guid) ?? 0, listened: listenedSet.has(guid) };
    });
    return { kind: "podcast", pace: state!.plan!.episodesPerDay, href: `/dashboard/sogp/listen?day=${planDay.dayNumber}`, series: parsed[0]?.series ?? "Your podcast plan", dayNumber: planDay.dayNumber,
      episodes: parsed.map(({ part, duration, durationSeconds, positionSeconds, listened }) => ({ part, duration, durationSeconds, positionSeconds, listened })) };
  };
  // Real facts only: course completion for traditional, saved listens/positions for podcasts.
  let card: DashboardHomeData["card"];
  if (!course || !state?.revision && !course.tracks.some(track => track.completed)) {
    card = { kind: "start", href: course ? "/dashboard/sogp/path" : "/sogp/enrol" };
  } else if (planless) {
    card = { kind: "start", href: "/dashboard/sogp/path?open=podcast", meta: "Podcast", title: "Choose what to listen to", summary: "New episodes, past ones, or both", action: "Choose episodes" };
  } else if (video !== undefined) {
    // Today's teaching carries the videos themselves; with none left, the finished card below says so.
  } else if (podcast && waiting) {
    card = await podcastCard(waiting);
  } else if (since) {
    // Only new episodes, or every past one heard: the day's new episode, when there is one.
    if (newToday?.kind === "episode") {
      const { episode, heard } = newToday, positionSeconds = state!.progress.playbackPositions.find(row => row.episodeGuid === episode.guid)?.positionSeconds ?? 0;
      card = { kind: "podcast", pace: 1, href: newEpisodeHref(episode.guid), series: seriesOf(episode.title) ?? episode.title, dayNumber: 0,
        episodes: [{ part: partOf(episode.title), duration: episode.duration, durationSeconds: episode.duration.split(":").map(Number).reduce((total, value) => Number.isNaN(value) ? total : total * 60 + value, 0), positionSeconds, listened: heard }] };
    }
  } else if (!podcast && lesson) {
    card = { kind: "traditional", title: lesson.lesson.title, level: lesson.curriculumLevel ?? 1, href: `/dashboard/sogp/course/day/${lesson.dayNumber}`, completed: ordered.filter(track => track.completed).length, total: ordered.length };
  }
  // The plan day finished today stays today's teaching until tomorrow (user, 26 December 2026).
  const finishedDay = podcast ? planDayHeardToday(state, new Set(heardToday)) : null;
  const heardCard = finishedDay ? await podcastCard(finishedDay) : null;
  // The month starts now, alongside what follows, rather than after it (speed, 2 December 2026).
  // A saved path counts, teachings or not: Prayer Watch and Bible reading don't wait on a plan (user, 2 December 2026).
  const pathChosen = card?.kind !== "start" || Boolean(state?.revision);
  const monthRead = journey && pathChosen ? getMonthCalendarData(userId, { state, course }).catch(() => null) : Promise.resolve(null);
  // Learning's own rules (user, 27 November): withdrawn says so; finishing every level or a
  // plan says so and offers another path (user, 2 December 2026: SOGP is all three paths, so
  // what's next is chosen on the path page, not a podcast-only page).
  if (course) {
    const chosen = Boolean(state?.revision || course.tracks.some(track => track.completed));
    const published = course.tracks.filter(track => track.lesson.status === "published" && track.dayNumber != null);
    // Finished means every teaching in the order taken: all three levels, or every pick.
    const doneAll = !podcast && video === undefined && !since && ordered.length > 0 && ordered.every(track => track.completed);
    const endsAt = course.cohort?.endsAt;
    const ended = course.learnerState === "completed" || (endsAt ? Date.now() > new Date(endsAt).getTime() : false);
    if (course.learnerState === "withdrawn") {
      if (chosen) card = { kind: "withdrawn", title: card?.kind === "traditional" ? card.title : card?.kind === "podcast" ? card.series : "Your SOGP journey" };
    } else if (chosen && video !== undefined && !waiting) {
      card = { kind: "finished", tracks: published.length, certificate: Boolean(course.certificate && !course.certificate.revokedAt), plan: { listened: state!.progress.listenedEpisodeGuids.filter(guid => planned!.has(guid)).length, unit: "video" } };
    } else if (chosen && podcast && !waiting && !since) {
      card = { kind: "finished", tracks: published.length, certificate: Boolean(course.certificate && !course.certificate.revokedAt), plan: { listened: state.progress.listenedEpisodeGuids.filter(guid => planned!.has(guid)).length, unit: "episode" } };
    } else if (chosen && doneAll) {
      card = { kind: "finished", tracks: ordered.length, certificate: Boolean(course.certificate && !course.certificate.revokedAt), ...(doctrinalPicks(state) ? { plan: { listened: ordered.length, unit: "teaching" as const } } : {}) };
    } else if (chosen && ended && (card?.kind === "traditional" || card?.kind === "podcast")) {
      // Cohort over, SOGP not finished: as on Learning, the lessons stay open and the card says why.
      card = { ...card, ended: true };
    }
  }
  // The shared month (Pastor, 25 November 2026); unreadable, Home shows Today without it.
  // Today's Prayer Watch and Bible data come with Home, so their report sheets open at once.
  const [month, devotion, reports, assignment, online, reasons, reportCard] = await Promise.all([monthRead, devotionRead, reportsRead, assignmentRead, onlineRead, reasonsRead, cardRead]);
  const todayDevotion = month ? devotion : null;
  const teachingCard = card?.kind === "withdrawn" ? null : heardCard ?? (card?.kind === "podcast" ? card : null);
  const teachingDay = heardCard ? finishedDay : waiting;
  const planTeaching: HomePodcastTeaching = teachingCard && (teachingDay || !since) ? { title: `${teachingCard.series} · ${teachingCard.episodes.map(episode => episode.part.replace(" ", "\u00a0")).join(" and ")}`, href: teachingCard.href, done: teachingCard.episodes.every(episode => episode.listened),
    ...(teachingDay ? { plan: { guids: teachingDay.episodeGuids, revision: state?.revision ?? 0 } } : {}) } : null;
  const podcastTeaching = video !== undefined ? video : newToday ? followedTeaching(newToday, planTeaching, state?.revision ?? 0) : planTeaching;
  const sogp: HomeSogp | null = journey ? {
    cohortTitle: journey.cohort.title,
    weekLabel: cohortWeekLabel(journey.cohort.startsAt, journey.cohort.endsAt, day),
    // On the podcast path, today's teaching is the plan's day, ticked by the player.
    // Your SOGP days wait until a path is chosen, so a new enrolee isn't told to catch up (fix 2).
    today: !pathChosen ? null : homeSogpToday(journey.days, day, isPlanPath(state?.path)
      ? card?.kind === "withdrawn" ? null : podcastTeaching
      : undefined, month?.morningPrayedToday ?? false),
    month: month ? { key: month.month.key, name: month.month.name, todayKey: month.todayKey, daysLeft: month.month.daysLeft, daysSoFar: month.month.daysSoFar, podcast: month.podcast, days: month.days, reportDays: viewer.capabilities.reporting ? reportableDateKeys(day) : null, devotion: todayDevotion ? { [day]: todayDevotion } : undefined } : null,
    group,
    invite,
  } : null;
  return {
    day, card, sogp, reportCard,
    tasks: { reports: reports?.rows ?? null, ministry: reports?.kinds ?? null, online, reasons: reasons ?? {}, assignment: assignment ? { goals: assignment.goals } : null, minutesNow: lagosMinutes() },
    leaderboard: leaderboard ? previewMonthlyLeaderboard(leaderboard) : null,
    learning: video !== undefined ? {
      title: video?.title ?? "Your video series is complete", href: video?.href ?? "/dashboard/sogp/path?open=video", action: video ? "Watch" : "Choose a series",
      completed: state!.progress.listenedEpisodeGuids.filter(guid => planned!.has(guid)).length, total: planned!.size, enrolled: true, unit: "videos",
      pathLabel: videoChoiceLine(chosenSeries(state!.plan, heardSet)) || "Video series",
    } : podcast ? {
      title: waiting ? `Day ${waiting.dayNumber} is waiting for you` : "Your current plan is complete",
      href: waiting ? `/dashboard/sogp/listen?day=${waiting.dayNumber}` : "/dashboard/sogp/path?open=podcast",
      action: waiting ? "Resume listening" : "Choose episodes",
      completed: state.progress.listenedEpisodeGuids.filter(guid => planned!.has(guid)).length,
      total: planned!.size,enrolled: true,unit: "episodes",
      pathLabel: state.path === "podcast_two" ? "30 min a day · Podcast path" : "15 min a day · Podcast path",
    } : since ? {
      title: "New podcast episodes", href: newToday?.kind === "episode" ? newEpisodeHref(newToday.episode.guid) : "/dashboard/podcast", action: "Listen",
      completed: 0, total: 0, enrolled: true, unit: "episodes", pathLabel: "New episodes · Podcast path",
    } : {
      title: lesson?.lesson.title ?? (course ? "Your SOGP journey" : "Start SOGP"),
      href: lesson ? `/dashboard/sogp/course/day/${lesson.dayNumber}` : course ? "/dashboard/sogp" : "/sogp/enrol",
      action: next ? "Continue lesson" : lesson ? "Open lesson" : course ? "Open learning" : "Start learning",
      completed: course?.tracks.filter(track => track.completed).length ?? 0,
      total: course?.tracks.length ?? 0, enrolled: course !== null,
    },
  };
}
